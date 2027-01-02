<div align="center">

<img src="https://raw.githubusercontent.com/stackin-io/n8n-nodes-stackin/main/docs/assets/stackin.png" alt="Stackin n8n community node for NF-e and NFS-e" width="120" />

**Integrate once. Issue everywhere.**

[![n8n](https://img.shields.io/badge/n8n-community%20node-ff6d5a?style=flat-square)](https://docs.n8n.io/integrations/community-nodes/installation/)
[![Node](https://img.shields.io/badge/node-22-blue?style=flat-square)](package.json)
[![npm](https://img.shields.io/npm/v/n8n-nodes-stackin?style=flat-square)](https://www.npmjs.com/package/n8n-nodes-stackin)
[![License](https://img.shields.io/badge/license-MIT-informational?style=flat-square)](LICENSE)

[API Reference](https://docs.stackin.io) · [Stackin](https://stackin.io)

</div>

---

# n8n-nodes-stackin: n8n node for NF-e and NFS-e (nota fiscal)

[n8n](https://n8n.io) community nodes for [Stackin](https://stackin.io), the API that issues Brazilian electronic invoices (*nota fiscal eletrônica*): **NFS-e** for services and **NF-e** for goods, authorized by the SEFAZ and the city authorities. Automate invoicing from any n8n workflow with a handful of business fields: nothing about certificates, XML, signing or SOAP, because Stackin resolves all of that from the issuer's own configuration.

- **Stackin** node: issue, get, list, cancel and download the PDF of invoices; manage clients and catalog items; read the company.
- **Stackin Trigger** node: starts a workflow when an invoice is authorized, rejected, cancelled or corrected.

## Install

Follow the [community nodes installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) and install the package:

```text
n8n-nodes-stackin
```

## Credentials

Create the company and send its A1 certificate in the [Stackin dashboard](https://app.stackin.io). The **Authentication** parameter of each node picks the credential.

### Stackin OAuth2 API (default)

Click **Connect**, sign in to Stackin, choose the company or companies and the environment, and approve. n8n registers itself with Stackin, so there is no client ID or secret to copy. The connection asks for `invoice:read`, `invoice:issue`, `invoice:write`, `invoice:cancel`, `webhook:manage` and `company:write`.

- **Homologation and production are two connections.** The environment is the one you approved.
- When the connection covers more than one company, pick the company in the node's **Company** parameter. With a single company, leave it on the default.
- n8n renews the access token on its own. If a workflow does not run for more than 30 days, the refresh token expires and the credential needs **Connect** again. For workflows that run rarely, use an API key.

### Stackin API

Paste an API key created in the Stackin dashboard. A key belongs to one company and one environment and does not expire, so the **Company** parameter does not apply.

## Operations

### Invoice

| Operation | What it does |
|---|---|
| Issue | Issues an NFS-e or an NF-e from a saved client or the recipient fields, the lines and an optional **Idempotency Key** under **Options** |
| Get | Retrieves an invoice by access key |
| Get Many | Lists invoices, filtered by document type, status or external reference |
| Cancel | Cancels an authorized invoice with a reason of 15 to 256 characters |
| Get PDF | Downloads the printed document (DANFE or DANFSe) as binary data |
| Validate | Runs every check of an issuance with the same fields as Issue, and returns `valid` and `warnings`. Nothing is sent to the authorizer |
| Correct | Files a correction letter (CC-e) of 15 to 1000 characters against an authorized NF-e |
| Reissue | Retries the submission of a previous invoice by its ID, with an optional **Idempotency Key** under **Options** |
| Explain Rejection | Returns why an invoice was refused, in plain words, and what to change |
| Get Submissions | Returns one item per attempt made for an invoice, with what the authorizer answered |
| Get Stats | Returns the invoice counts of the company over the last 1 to 365 days, set in **Options → Days** |

An NF-e needs an NCM and a CFOP on every line, from the catalog item or typed on the line, and a complete recipient address. Stackin never infers those codes. Anything the node has no field for, such as transport, payments or the `nfse` details, goes in **Additional Fields → Additional Body (JSON)** and is merged into the request. A saved client is chosen in **Additional Fields → Saved Client**. The field names are those of the [API reference](https://docs.stackin.io).

**Idempotency Key** (**Options** of Issue, Cancel and Reissue). Repeating a request with the same key and body returns the first response instead of issuing a second invoice. Keys are kept for 24 hours. Use the ID of the event that started the workflow, such as a payment ID, so a re-run never issues twice.

### Client

Create, Get, Get Many, Update and Deactivate. A saved client fills the recipient of an invoice.

### Item

Create or Update, Get, Get Many, Update, Deactivate and Classify. Classify returns a suggested fiscal classification for a description, with the recipient state and earlier answers under **Options**; it is never saved on an item. A catalog item carries the description, price and fiscal codes, so an invoice line only needs the item.

### Company

Get returns the company the credential reaches. Get Usage returns the plan behind the company and how much of it is used. Update changes the address, the fiscal fields or the activity check, each given as JSON or a toggle, and sends only the ones you set.

### Numbering Invalidation

Create reports a never-used NF-e numbering range (series, first and last number, and a reason of 15 to 255 characters) to the authorizer. Get Many lists the invalidated ranges of the company.

### Received Invoice

| Operation | What it does |
|---|---|
| Get Many | Lists the documents suppliers issued against the company |
| Sync | Asks the SEFAZ for the documents that are new since the last read |
| Get XML | Downloads the XML of a received invoice as binary data |
| Manifest | Sends the recipient answer to a received NF-e: Confirmation of the Operation, Awareness of the Operation, Unknown Operation or Operation Not Performed. Only Operation Not Performed takes a **Reason**, which is then required |

### Reference Data

| Operation | What it does |
|---|---|
| Get Taxpayer | Looks a taxpayer up by its exact tax ID and country |
| Get Fiscal Code | Retrieves one code of a classification, such as a CFOP or an NCM |
| Search Fiscal Codes | Searches a classification by code or description, or pages through all of them |
| Search Cities | Finds the municipalities whose name starts with a text, with their IBGE code |
| Suggest NBS | Returns the NBS codes that NFS-e Anexo VIII correlates with a service code |
| Calculate IBS/CBS | Simulates the NF-e IBS/CBS group of the items given as JSON. Nothing is issued or stored |

Optional parameters are in **Options**, **Filters** or **Additional Fields**: the country of a reference lookup, the kind and text of a fiscal code search, the state of a city search, and the rates of Calculate IBS/CBS.

Every **Get Many** operation has **Return All** and **Limit**. Invoice, Client and Item also have **Simplify**, which returns a short version of each record.

## Stackin Trigger

When the workflow is activated, the trigger registers a webhook in your Stackin account and removes it when the workflow is deactivated. It starts the workflow on these events:

- Invoice Authorized
- Invoice Rejected
- Invoice Cancelled
- Invoice Corrected

Every delivery is signed. The trigger checks the signature (HMAC-SHA256 over the timestamp and the raw body, with a five-minute tolerance) against a secret it creates, and answers 401 to anything else.

- Your n8n instance must be reachable over **HTTPS** from the internet. Stackin does not deliver to private addresses.
- The trigger receives the events of the connection's environment: a homologation connection only receives homologation events.

## Example workflows

1. **Paid order to NFS-e.** A payment trigger, such as Stripe Trigger, then **Stackin → Invoice → Issue** with the payment ID as the **Idempotency Key**.
2. **Authorized invoice to the customer.** **Stackin Trigger** (Invoice Authorized), then **Stackin → Invoice → Get PDF**, then an email node that sends the file.
3. **Rejected invoice to the team.** **Stackin Trigger** (Invoice Rejected), then a chat or email node with the reason from the payload.

Importable workflows, each run end to end against homologation, are in [`examples/`](examples):

| File | What it does |
|---|---|
| `issue-nfse-pdf.json` | Issues an NFS-e, consults it and downloads the PDF |
| `fiscal-lookups.json` | Looks up a taxpayer, a city, fiscal codes, an NBS suggestion and an IBS/CBS calculation |
| `client-lifecycle.json` | Creates, reads, updates, lists and deactivates a client |

In n8n, open **Workflows → Import from file**, then pick your Stackin credential on each node.

Complete templates with sticky notes, placeholders and error handling are in [`templates/`](templates).

Complete templates with sticky notes, placeholders and error handling are in [`templates/`](templates).

## Development

```bash
nvm use
npm ci
npm run lint
npm test
npm run build
```

Commit convention lives in [`CONTRIBUTING.md`](CONTRIBUTING.md), not here.
