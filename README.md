# n8n-nodes-stackin

[n8n](https://n8n.io) community nodes for [Stackin](https://stackin.io), the API that issues Brazilian electronic invoices: **NFS-e** for services and **NF-e** for goods.

- **Stackin** node: issue, get, list, cancel and download the PDF of invoices; manage clients and catalog items; read the company and its readiness to issue.
- **Stackin Trigger** node: start a workflow when an invoice is authorized, rejected, cancelled or corrected.

[Installation](#installation) · [Credentials](#credentials) · [Operations](#operations) · [Stackin Trigger](#stackin-trigger) · [Example workflows](#example-workflows) · [Compatibility](#compatibility)

## Installation

Follow the [community nodes installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) and install the package `n8n-nodes-stackin`.

## Credentials

Create a Stackin account and send the company's A1 certificate in the [Stackin dashboard](https://app.stackin.io). Issuing is free in homologation (test) and is charged per authorized document in production.

Both credentials work with every node. The node's **Authentication** parameter picks one.

### Stackin OAuth2 API (default)

Click **Connect**, sign in to Stackin, choose the company or companies and the environment, and approve. n8n registers itself with Stackin, so there is no client ID or secret to copy. The connection asks for these permissions: `invoice:read`, `invoice:issue`, `invoice:write`, `invoice:cancel` and `webhook:manage`.

- **Homologation and production are two connections.** The environment is the one you approved.
- When the connection covers more than one company, pick the company in the node's **Company** parameter. With a single company, leave it on the default.
- n8n refreshes the access token on its own. If a workflow does not run for more than 30 days, the refresh token expires and the credential needs **Connect** again. Use an API key for workflows that run rarely.

### Stackin API

Paste an API key created in the Stackin dashboard. A key belongs to one company and one environment (a test key works in homologation, a production key in production) and does not expire. The **Company** parameter does not apply.

## Operations

### Invoice

| Operation | What it does |
|---|---|
| Issue | Issues an NFS-e or an NF-e. Takes a saved client or the recipient fields, the lines, and an optional **Idempotency Key** |
| Get | Retrieves an invoice by access key |
| Get Many | Lists invoices, filtered by document type, status or external reference |
| Cancel | Cancels an authorized invoice with a reason of 15 to 256 characters |
| Get PDF | Downloads the printed document (DANFE or DANFSe) as binary data |

An NF-e needs an NCM and a CFOP on every line, either from the catalog item or typed on the line, and a complete recipient address. Stackin never infers those codes. Anything the node does not have a field for, such as transport, payments or the `nfse` details, goes in **Additional Fields → Additional Body (JSON)** and is merged into the request; the field names are those of the [Stackin API reference](https://docs.stackin.io).

**Idempotency Key.** Repeating a request with the same key and body returns the first response instead of issuing a second invoice. Keys are kept for 24 hours. Use the ID of the event that started the workflow, such as a payment ID, so a re-run never issues twice.

### Client

Create, Get, Get Many, Update and Deactivate. Saved clients fill the recipient of an invoice.

### Item

Create or Update, Get, Get Many, Update and Deactivate. A catalog item carries the description, price and fiscal codes, so an invoice line only needs the item.

### Company

Get returns the company and whether it is ready to issue (certificate sent, data complete). Run it first in a new workflow.

All **Get Many** operations have **Return All** and **Limit**, and return a short version of each record when **Simplify** is on.

## Stackin Trigger

When the workflow is activated, the trigger registers a webhook in your Stackin account, and removes it when the workflow is deactivated. It starts the workflow on these events:

- Invoice Authorized
- Invoice Rejected
- Invoice Cancelled
- Invoice Corrected

Every delivery is signed. The trigger checks the signature (HMAC-SHA256 over the timestamp and the raw body, with a five-minute tolerance) against a secret it creates, and answers 401 to anything else.

- Your n8n instance must be reachable over **HTTPS** from the internet. Stackin does not deliver to private addresses.
- The trigger receives the events of the connection's environment: a homologation connection only receives homologation events.

## Example workflows

1. **Paid order to NFS-e.** A payment trigger (for example Stripe Trigger), then **Stackin → Invoice → Issue**, with the payment ID as the **Idempotency Key**.
2. **Authorized invoice to customer.** **Stackin Trigger** (Invoice Authorized), then **Stackin → Invoice → Get PDF**, then an email node that sends the file.
3. **Rejected invoice to the team.** **Stackin Trigger** (Invoice Rejected), then a chat or email node with the reason from the payload.

## Compatibility

Tested with n8n 2.x on Node.js 22. The package has no runtime dependencies.

## Resources

- [Stackin API reference](https://docs.stackin.io)
- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)

## License

[MIT](LICENSE)
