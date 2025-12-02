import { json, type ActionFunctionArgs, type LoaderFunctionArgs } from "@remix-run/node";
import { useLoaderData, useSubmit, Link } from "@remix-run/react";
import { Page, Card, Layout, Text, Button, IndexTable, useIndexResourceState, Badge, Box, Modal, Toast, Frame } from "@shopify/polaris";
import { authenticate } from "../shopify.server";
import { useState, useCallback } from "react";
import db from "../db.server";
import { DeleteIcon, EditIcon, ViewIcon } from "@shopify/polaris-icons";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);

  const tickets = await db.ticket.findMany({
    orderBy: { createdAt: "desc" },
  });

  return json({ tickets });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  await authenticate.admin(request);

  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "delete") {
    const id = Number(formData.get("id"));
    await db.ticket.delete({ where: { id } });
    return json({ success: true, message: "Ticket deleted successfully" });
  }

  return json({ success: false }, { status: 400 });
};

export default function TicketManagementPage() {
  const { tickets } = useLoaderData<typeof loader>();
  const submit = useSubmit();
  const [activeModal, setActiveModal] = useState<'delete' | null>(null);
  const [selectedTicket, setSelectedTicket] = useState<number | null>(null);
  const [toastActive, setToastActive] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    setToastActive(true);
  }, []);

  const resourceState = useIndexResourceState(
    tickets,
    {
      selectedResources: [],
      allResourcesSelected: false,
    }
  );

  const handleDeleteClick = (id: number) => {
    setSelectedTicket(id);
    setActiveModal('delete');
  };

  const confirmDelete = () => {
    if (selectedTicket) {
      const formData = new FormData();
      formData.append("intent", "delete");
      formData.append("id", String(selectedTicket));
      submit(formData, { method: "post" });
      showToast("Ticket deleted successfully");
      setActiveModal(null);
      setSelectedTicket(null);
    }
  };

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

  const rowMarkup = tickets.map((ticket, index) => (
    <IndexTable.Row
      id={ticket.id.toString()}
      key={ticket.id}
      selected={resourceState.selectedResources.includes(ticket.id.toString())}
      position={index}
    >
      <IndexTable.Cell>
        <Text variant="bodyMd" fontWeight="bold" as="span">
          #{ticket.id}
        </Text>
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Box maxWidth="200px">
          <Text as="p" variant="bodyMd" truncate>
            {ticket.title}
          </Text>
          <Text as="p" variant="bodySm">
            {ticket.content.substring(0, 50)}...
          </Text>
        </Box>
      </IndexTable.Cell>
      <IndexTable.Cell>
        {getStatusBadge(ticket.status)}
      </IndexTable.Cell>
      <IndexTable.Cell>
        {new Date(ticket.createdAt).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        })}
      </IndexTable.Cell>
      <IndexTable.Cell>
        <div style={{ display: 'flex', gap: '8px' }}>
          <Link to={`/app/ticket/${ticket.id}/view`}>
            <Button size="slim" icon={ViewIcon}>
              View
            </Button>
          </Link>
          <Link to={`/app/ticket/${ticket.id}/edit`}>
            <Button size="slim" icon={EditIcon}>
              Edit
            </Button>
          </Link>
          <Button
            size="slim"
            tone="critical"
            icon={DeleteIcon}
            onClick={() => handleDeleteClick(ticket.id)}
          >
            Delete
          </Button>
        </div>
      </IndexTable.Cell>
    </IndexTable.Row>
  ));

  const toastMarkup = toastActive ? (
    <Toast content={toastMessage} onDismiss={() => setToastActive(false)} />
  ) : null;

  const deleteModal = (
    <Modal
      open={activeModal === 'delete'}
      onClose={() => setActiveModal(null)}
      title="Delete Ticket"
      primaryAction={{
        content: 'Delete',
        destructive: true,
        onAction: confirmDelete,
      }}
      secondaryActions={[
        {
          content: 'Cancel',
          onAction: () => setActiveModal(null),
        },
      ]}
    >
      <Modal.Section>
        <p>Are you sure you want to delete this ticket? This action cannot be undone.</p>
      </Modal.Section>
    </Modal>
  );

  return (
    <Frame>
      <Page
        title="Ticket Management"
        primaryAction={{
          content: 'Create Ticket',
          url: '/app/ticket/create',
        }}
        secondaryActions={[
          {
            content: 'Export',
            onAction: () => { },
          },
        ]}
      >
        <Layout>
          <Layout.Section>
            <Card>
              <IndexTable
                resourceName={{ singular: 'ticket', plural: 'tickets' }}
                itemCount={tickets.length}
                selectedItemsCount={
                  resourceState.selectedResources.length === tickets.length
                    ? 'All'
                    : resourceState.selectedResources.length
                }
                onSelectionChange={resourceState.handleSelectionChange}
                headings={[
                  { title: 'No #' },
                  { title: 'Inquiry' },
                  { title: 'Status' },
                  { title: 'Date' },
                  { title: 'Actions' },
                ]}
                hasZebraStriping
              >
                {rowMarkup}
              </IndexTable>
            </Card>
          </Layout.Section>
        </Layout>
        {deleteModal}
        {toastMarkup}
      </Page>
    </Frame>
  );
}