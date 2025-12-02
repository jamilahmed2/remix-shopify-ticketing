import { json, type ActionFunctionArgs, type LoaderFunctionArgs } from "@remix-run/node";
import { useSubmit, Form, useNavigate } from "@remix-run/react";
import { Page, Layout, Card, TextField, Button, Select, BlockStack } from "@shopify/polaris";
import { authenticate } from "../shopify.server";
import { useState, useCallback } from "react";
import db from "../db.server";
import { ArrowLeftIcon } from "@shopify/polaris-icons";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);
  return json({});
};

export const action = async ({ request }: ActionFunctionArgs) => {
  await authenticate.admin(request);
  
  const formData = await request.formData();
  const title = formData.get("title") as string;
  const content = formData.get("content") as string;
  const status = formData.get("status") as string;
  const email = formData.get("email") as string;
  
  // Validate required fields
  if (!title || !content || !email) {
    return json({ 
      success: false, 
      error: "All fields are required" 
    }, { status: 400 });
  }
  
  try {
    const ticket = await db.ticket.create({
      data: {
        title: title.trim(),
        content: content.trim(),
        status: status || "pending",
        email: email.trim(),
      },
    });
    
    return json({ 
      success: true, 
      ticketId: ticket.id,
      message: "Ticket created successfully" 
    });
    
  } catch (error) {
    console.error("Error creating ticket:", error);
    return json({ 
      success: false, 
      error: "Failed to create ticket" 
    }, { status: 500 });
  }
};

export default function CreateTicketPage() {
  const submit = useSubmit();
  const navigate = useNavigate();
  
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [status, setStatus] = useState("pending");
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    
    if (!title.trim()) newErrors.title = "Title is required";
    if (!email.trim()) newErrors.email = "Email is required";
    if (!content.trim()) newErrors.content = "Content is required";
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  
  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setIsSubmitting(true);
    
    const formData = new FormData();
    formData.append("title", title);
    formData.append("content", content);
    formData.append("status", status);
    formData.append("email", email);
    
    submit(formData, { 
      method: "post",
      replace: true,
    });
    
    // Navigate after a short delay to allow form submission
    setTimeout(() => {
      navigate("/app/ticketmanagement");
    }, 500);
    
  }, [title, content, status, email, submit, navigate]);
  
  const statusOptions = [
    { label: 'Pending', value: 'pending' },
    { label: 'Answered', value: 'answered' },
    { label: 'Closed', value: 'closed' },
  ];

  return (
    <Page
      backAction={{
        content: 'Back to Tickets',
        url: '/app/ticketmanagement',
      }}
      title="Create New Ticket"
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
                    onChange={(value) => {
                      setTitle(value);
                      if (errors.title) setErrors({...errors, title: ''});
                    }}
                    autoComplete="off"
                    error={errors.title}
                    disabled={isSubmitting}
                  />
                  
                  <TextField
                    label="Email"
                    value={email}
                    onChange={(value) => {
                      setEmail(value);
                      if (errors.email) setErrors({...errors, email: ''});
                    }}
                    type="email"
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
                    onChange={(value) => {
                      setContent(value);
                      if (errors.content) setErrors({...errors, content: ''});
                    }}
                    multiline={4}
                    autoComplete="off"
                    error={errors.content}
                    disabled={isSubmitting}
                  />
                  
                  <div style={{ display: 'flex', gap: '8px', marginTop: '20px' }}>
                    <Button 
                      variant="primary" 
                      submit
                      loading={isSubmitting}
                    >
                      Create Ticket
                    </Button>
                    <Button 
                      onClick={() => navigate('/app/ticketmanagement')}
                      disabled={isSubmitting}
                    >
                      Cancel
                    </Button>
                  </div>
                </BlockStack>
              </Form>
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}