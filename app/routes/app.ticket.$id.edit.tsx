import { json, type ActionFunctionArgs, type LoaderFunctionArgs } from "@remix-run/node";
import { useLoaderData, useSubmit, Form, useNavigate, useActionData } from "@remix-run/react";
import { Page, Layout, Card, TextField, Button, Select, BlockStack, Toast, Frame } from "@shopify/polaris";
import { authenticate } from "../shopify.server";
import { useState, useEffect, useCallback } from "react";
import db from "../db.server";

export const loader = async ({ params, request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);
  const ticketId = Number(params.id);
  const ticket = await db.ticket.findUnique({ where: { id: ticketId } });
  if (!ticket) throw new Response("Ticket not found", { status: 404 });
  return json({ ticket });
};

export const action = async ({ params, request }: ActionFunctionArgs) => {
  await authenticate.admin(request);
  const formData = await request.formData();
  const title = formData.get("title") as string;
  const content = formData.get("content") as string;
  const status = formData.get("status") as string;
  const email = formData.get("email") as string;

  if (!title?.trim()) return json({ success: false, error: "Title is required" }, { status: 400 });
  if (!content?.trim()) return json({ success: false, error: "Content is required" }, { status: 400 });
  if (!email?.trim()) return json({ success: false, error: "Email is required" }, { status: 400 });

  const ticketId = Number(params.id);
  try {
    const updatedTicket = await db.ticket.update({
      where: { id: ticketId },
      data: {
        title: title.trim(),
        content: content.trim(),
        status: status || "pending",
        email: email.trim(),
      },
    });
    return json({ success: true, ticketId: updatedTicket.id, message: "Ticket updated successfully" });
  } catch (error: any) {
    return json({ success: false, error: `Database error: ${error.message || "Unknown error"}` }, { status: 500 });
  }
};

export default function EditTicketPage() {
  const { ticket } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const submit = useSubmit();
  const navigate = useNavigate();

  const [title, setTitle] = useState(ticket.title || "");
  const [content, setContent] = useState(ticket.content || "");
  const [status, setStatus] = useState(ticket.status || "pending");
  const [email, setEmail] = useState(ticket.email || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toastActive, setToastActive] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    if (actionData) {
      if (actionData.success) {
        // setToastMessage(actionData.message || "✅ Ticket updated successfully!");
        setToastActive(true);
        setTimeout(() => navigate(`/app/ticket/${ticket.id}/view`), 1500);
      } else {
        // setToastMessage(`❌ ${actionData.error || "Failed to update ticket"}`);
        setToastActive(true);
        setIsSubmitting(false);
      }
    }
  }, [actionData, navigate, ticket.id]);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const newErrors: Record<string, string> = {};
      if (!title.trim()) newErrors.title = "Title is required";
      if (!email.trim()) newErrors.email = "Email is required";
      if (!content.trim()) newErrors.content = "Content is required";
      if (Object.keys(newErrors).length > 0) {
        setErrors(newErrors);
        return;
      }
      setIsSubmitting(true);
      setErrors({});

      const formData = new FormData();
      formData.append("title", title);
      formData.append("content", content);
      formData.append("status", status);
      formData.append("email", email);

      submit(formData, { method: "post", action: `/app/ticket/${ticket.id}/edit` });
    },
    [title, content, status, email, submit, ticket.id]
  );

  const statusOptions = [
    { label: "Pending", value: "pending" },
    { label: "Answered", value: "answered" },
    { label: "Closed", value: "closed" },
  ];

  return (
    <Frame>
    <Page
      backAction={{ content: "Back", onAction: () => navigate(`/app/ticket/${ticket.id}/view`) }}
      title={`Edit Ticket #${ticket.id}`}
    >
      <Layout>
        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <Form method="post" onSubmit={handleSubmit}>
                <BlockStack gap="400">
                  <TextField
                    label="Title"
                    value={title}
                    onChange={(v) => {
                      setTitle(v);
                      if (errors.title) setErrors((prev) => ({ ...prev, title: "" }));
                    }}
                    autoComplete="off"
                    error={errors.title}
                    disabled={isSubmitting}
                  />
                  <TextField
                    label="Email"
                    type="email"
                    value={email}
                    onChange={(v) => {
                      setEmail(v);
                      if (errors.email) setErrors((prev) => ({ ...prev, email: "" }));
                    }}
                    autoComplete="off"
                    error={errors.email}
                    disabled={isSubmitting}
                  />
                  <Select
                    label="Status"
                    options={statusOptions}
                    value={status}
                    onChange={setStatus}
                    disabled={isSubmitting}
                  />
                  <TextField
                    label="Content"
                    value={content}
                    multiline={4}
                    onChange={(v) => {
                      setContent(v);
                      if (errors.content) setErrors((prev) => ({ ...prev, content: "" }));
                    }}
                    autoComplete="off"
                    error={errors.content}
                    disabled={isSubmitting}
                  />
                  <div style={{ display: "flex", gap: "12px", marginTop: "24px", paddingTop: "16px", borderTop: "1px solid #e1e3e5" }}>
                    <Button variant="primary" submit loading={isSubmitting} size="large">
                      {isSubmitting ? "Updating..." : "Update Ticket"}
                    </Button>
                    <Button onClick={() => navigate(`/app/ticket/${ticket.id}/view`)} disabled={isSubmitting} size="large">
                      Cancel
                    </Button>
                  </div>
                </BlockStack>
              </Form>
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>
      {toastActive && <Toast content={toastMessage} onDismiss={() => setToastActive(false)} duration={4000} />}
    </Page>
    </Frame>
  );
}
