import { json, type ActionFunctionArgs } from "@remix-run/node";
import { useLoaderData, useSubmit } from "@remix-run/react";
import { Page, Card, TextField, Button, List, Layout, BlockStack, Text, InlineStack } from "@shopify/polaris";
import { authenticate } from "../shopify.server";
import { useState } from "react";
import db from "../db.server";

// LOADER: Get todos from database (runs on page load)
export const loader = async ({ request }: { request: Request }) => {
  await authenticate.admin(request);
  
  const todos = await db.todo.findMany({
    orderBy: { createdAt: "desc" },
  });
  
  return json({ todos });
};

// ACTION: Handle add, toggle, delete, edit (FULL CRUD)
export const action = async ({ request }: ActionFunctionArgs) => {
  await authenticate.admin(request);
  
  const formData = await request.formData();
  const intent = formData.get("intent");
  
  if (intent === "add") {
    const text = formData.get("text") as string;
    if (text && text.trim()) {
      await db.todo.create({
        data: { text: text.trim(), completed: false },
      });
    }
  }
  
  if (intent === "toggle") {
    const id = Number(formData.get("id"));
    const todo = await db.todo.findUnique({ where: { id } });
    if (todo) {
      await db.todo.update({
        where: { id },
        data: { completed: !todo.completed },
      });
    }
  }
  
  if (intent === "edit") {
    const id = Number(formData.get("id"));
    const text = formData.get("text") as string;
    if (text && text.trim()) {
      await db.todo.update({
        where: { id },
        data: { text: text.trim() },
      });
    }
  }
  
  if (intent === "delete") {
    const id = Number(formData.get("id"));
    await db.todo.delete({ where: { id } });
  }
  
  if (intent === "clear-completed") {
    await db.todo.deleteMany({
      where: { completed: true },
    });
  }
  
  return json({ success: true });
};

// COMPONENT: The UI with FULL CRUD
export default function TodosPage() {
  const { todos } = useLoaderData<typeof loader>();
  const submit = useSubmit();
  const [newTodo, setNewTodo] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editText, setEditText] = useState("");

  const handleAddTodo = () => {
    if (newTodo.trim()) {
      const formData = new FormData();
      formData.append("intent", "add");
      formData.append("text", newTodo);
      submit(formData, { method: "post" });
      setNewTodo("");
    }
  };

  const handleToggle = (id: number) => {
    const formData = new FormData();
    formData.append("intent", "toggle");
    formData.append("id", String(id));
    submit(formData, { method: "post" });
  };

  const handleDelete = (id: number) => {
    const formData = new FormData();
    formData.append("intent", "delete");
    formData.append("id", String(id));
    submit(formData, { method: "post" });
  };

  const handleClearCompleted = () => {
    const formData = new FormData();
    formData.append("intent", "clear-completed");
    submit(formData, { method: "post" });
  };

  const startEditing = (id: number, text: string) => {
    setEditingId(id);
    setEditText(text);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditText("");
  };

  const saveEdit = (id: number) => {
    if (editText.trim()) {
      const formData = new FormData();
      formData.append("intent", "edit");
      formData.append("id", String(id));
      formData.append("text", editText);
      submit(formData, { method: "post" });
      setEditingId(null);
      setEditText("");
    }
  };

  const completedCount = todos.filter(t => t.completed).length;
  const activeCount = todos.length - completedCount;

  return (
    <Page title="TODO App - Full CRUD">
      <Layout>
        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              {/* Stats */}
              <InlineStack align="space-between">
                <Text as="p" variant="bodyMd">
                  📋 Total: {todos.length} | ✅ Completed: {completedCount} | 🔄 Active: {activeCount}
                </Text>
                {completedCount > 0 && (
                  <Button size="slim" onClick={handleClearCompleted} tone="critical">
                    Clear Completed
                  </Button>
                )}
              </InlineStack>

              {/* Add TODO Input */}
              <div onKeyDown={(e) => e.key === "Enter" && handleAddTodo()}>
                <TextField
                  label="New TODO"
                  value={newTodo}
                  onChange={setNewTodo}
                  placeholder="What needs to be done? (Press Enter to add)"
                  autoComplete="off"
                  connectedRight={
                    <Button onClick={handleAddTodo} variant="primary">
                      Add
                    </Button>
                  }
                />
              </div>

              {/* TODO List */}
              {todos.length > 0 ? (
                <List type="bullet">
                  {todos.map((todo) => (
                    <List.Item key={todo.id}>
                      {editingId === todo.id ? (
                        // EDIT MODE
                        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                          <div 
                            style={{ flex: 1 }} 
                            onKeyDown={(e) => {
                              if (e.key === "Enter") saveEdit(todo.id);
                              if (e.key === "Escape") cancelEditing();
                            }}
                          >
                            <TextField
                              label=""
                              value={editText}
                              onChange={setEditText}
                              autoComplete="off"
                              autoFocus
                            />
                          </div>
                          <Button onClick={() => saveEdit(todo.id)} variant="primary" size="slim">
                            Save
                          </Button>
                          <Button onClick={cancelEditing} size="slim">
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        // VIEW MODE
                        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                          <input
                            type="checkbox"
                            checked={todo.completed}
                            onChange={() => handleToggle(todo.id)}
                            style={{ cursor: "pointer" }}
                          />
                          <span 
                            style={{ 
                              textDecoration: todo.completed ? "line-through" : "none",
                              color: todo.completed ? "#999" : "#000",
                              flex: 1 
                            }}
                          >
                            {todo.text}
                          </span>
                          <Button 
                            onClick={() => startEditing(todo.id, todo.text)}
                            size="slim"
                          >
                            Edit
                          </Button>
                          <Button 
                            onClick={() => handleDelete(todo.id)} 
                            tone="critical" 
                            size="slim"
                          >
                            Delete
                          </Button>
                        </div>
                      )}
                    </List.Item>
                  ))}
                </List>
              ) : (
                <div style={{ 
                  textAlign: "center", 
                  padding: "40px 20px",
                  color: "#999" 
                }}>
                  <Text as="p" variant="bodyLg">
                    🎉 No todos yet! Add your first task above.
                  </Text>
                </div>
              )}
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}