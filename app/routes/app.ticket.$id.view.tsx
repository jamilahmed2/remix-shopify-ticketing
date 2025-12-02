import { json, type LoaderFunctionArgs } from "@remix-run/node";
import { useLoaderData, Link } from "@remix-run/react";
import { 
  Page, 
  Layout, 
  Card, 
  Text, 
  Badge, 
  Box, 
  Button, 
  Link as PolarisLink, 
  List, 
  Divider, 
  BlockStack 
} from "@shopify/polaris";
import { authenticate } from "../shopify.server";
import db from "../db.server";
import { ArrowLeftIcon, EditIcon } from "@shopify/polaris-icons";

export const loader = async ({ params, request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);
  
  const ticketId = Number(params.id);
  const ticket = await db.ticket.findUnique({
    where: { id: ticketId },
  });
  
  if (!ticket) {
    throw new Response("Ticket not found", { status: 404 });
  }
  
  return json({ ticket });
};

export default function TicketDetailPage() {
  const { ticket } = useLoaderData<typeof loader>();

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending':
        return <Badge tone="attention">Pending</Badge>;
      case 'answered':
        return <Badge tone="success">Answered</Badge>;
      case 'closed':
        return <Badge tone="critical">Closed</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  return (
    <Page
      backAction={{
        content: 'Back to Tickets',
        url: '/app/ticketmanagement',
      }}
      title={`Ticket #${ticket.id}`}
      primaryAction={{
        content: 'Edit Ticket',
        icon: EditIcon,
        url: `/app/ticket/${ticket.id}/edit`,
      }}
    >
      <Layout>
        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              {/* Header with ID and Status */}
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center' 
              }}>
                <Text variant="headingLg" as="h1">
                  {ticket.title}
                </Text>
                {getStatusBadge(ticket.status)}
              </div>

              <Divider />

              {/* Ticket Information */}
              <List type="bullet">
                <List.Item>
                  <Text as="span" variant="bodyMd" fontWeight="medium">
                    Email:
                  </Text>
                  <PolarisLink url={`mailto:${ticket.email}`}>
                    {ticket.email}
                  </PolarisLink>
                </List.Item>
                <List.Item>
                  <Text as="span"   variant="bodyMd" fontWeight="medium">
                    Created:
                  </Text>
                  <Text as="span" variant="bodyMd">
                    {new Date(ticket.createdAt).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </Text>
                </List.Item>
                <List.Item>
                  <Text as="span" variant="bodyMd" fontWeight="medium">
                    Last Updated:
                  </Text>
                  <Text as="span" variant="bodyMd">
                    {new Date(ticket.updatedAt).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </Text>
                </List.Item>
              </List>

              <Divider />

              {/* Ticket Content */}
              <Box padding="400">
                <Text variant="headingSm" as="h3">
                  Inquiry Details:
                </Text>
                <Box padding="200">
                  <Text as="span" variant="bodyLg">
                    {ticket.content}
                  </Text>
                </Box>
              </Box>

              {/* Action Buttons */}
              <div style={{ 
                display: 'flex', 
                gap: '8px', 
                marginTop: '20px' 
              }}>
                <Link to={`/app/ticket/${ticket.id}/edit`}>
                  <Button variant="primary">
                    Edit Ticket
                  </Button>
                </Link>
                <Link to="/app/ticketmanagement">
                  <Button>
                    Back to List
                  </Button>
                </Link>
              </div>
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}




