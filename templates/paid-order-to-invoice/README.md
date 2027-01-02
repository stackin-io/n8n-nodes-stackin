# Issue an NFS-e for every paid order with Stackin

## Description

A Brazilian business that sells services needs an NFS-e (nota fiscal de serviços eletrônica) for every paid order. This workflow turns a "paid order" call from your shop or payment system into an NFS-e issued through Stackin, without certificates, XML or SOAP on your side.

It validates the order, issues the invoice with the order ID as idempotency key (the same order sent twice returns the first invoice instead of issuing a second one), answers the caller with the invoice ID and status, and, when Stackin refuses the issuance, posts an alert to your chat and answers 502 so the caller can retry.

## How it works

1. **Receive paid order**: webhook, POST. Body shape in the sticky note.
2. **Settings** (Edit Fields): `alertUrl` (chat webhook) and `serviceCode` (LC 116/2003 item, for example `1.07`).
3. **Order has the required data?**: needs `order.id`, `order.total` above zero, `customer.name` and `customer.tax_id`. Otherwise **Answer 422 for incomplete order**.
4. **Issue NFS-e** (Stackin → Invoice → Issue): recipient from the customer, one line from the order total, **Idempotency Key** and **External Reference** set to the order ID.
5. Success: **Answer 200 with the invoice** returns `invoice_id`, `status` and `access_key`.
6. Failure (error output): **Describe the failed issuance**, **Post failure alert**, **Answer 502 so the caller retries**.

## Set up

1. Install the community node (below) and add a **Stackin OAuth2 API** credential: click **Connect**, sign in to Stackin, choose the company and the environment. Use a homologation connection first; invoices issued there have no fiscal value.
2. Select the credential on **Issue NFS-e**.
3. Open **Settings** and replace `alertUrl` and `serviceCode`.
4. Activate the workflow and send paid orders to the Production URL of **Receive paid order**.

Example call (synthetic data):

```bash
curl -X POST "$N8N_WEBHOOK_URL" -H "Content-Type: application/json" -d '{"order":{"id":"ORD-1001","total":150.0,"description":"Monthly plan"},"customer":{"name":"Example Customer Ltda","tax_id":"00000000000191","email":"customer@example.com"}}'
```

## Credentials and permissions

- Stackin OAuth2 API (or a Stackin API key: switch **Authentication** on the node). The company needs its A1 certificate and its service settings registered in the Stackin dashboard.
- An HTTPS webhook URL for alerts, from any chat or incident tool that accepts `{"text": "..."}`. No credential is stored for it in this template; put the secret in the URL only if your tool requires it and keep the workflow private.

## Errors and repeated calls

- Incomplete order: 422, nothing is sent to Stackin.
- Stackin refuses the request (unknown service code, company without certificate, and so on): alert plus 502. Fix the cause, then send the order again.
- The same order sent again within 24 hours with the same body returns the first invoice. Use one order ID per order.

## Limitations

- NFS-e only, one line per order. An NF-e needs NCM, CFOP and a full recipient address per line; start from the **NF-e pre-issue check** template.
- The answer shows the status at issuance time. If it is not final, the decision arrives later as an `invoice.authorized` or `invoice.rejected` event, which the Stackin Trigger node can receive.

## Community node

Package: [`n8n-nodes-stackin`](https://www.npmjs.com/package/n8n-nodes-stackin), version tested: **0.3.1**. Install it from **Settings → Community Nodes** ([installation guide](https://docs.n8n.io/integrations/community-nodes/installation/)). On n8n Cloud only verified community packages can be installed; a self-hosted instance can install any community package.

## Tested with

- n8n 2.50.24 (npm, Node 24.22.3) and `n8n-nodes-stackin` 0.3.1 installed as a community node, on a clean instance.
- The exact `workflow.json` of this folder was imported with the n8n CLI; n8n resolved both Stackin nodes, every parameter and option was checked against the node definitions of 0.3.1, and every connection points to an existing node and output.
- Executed with a placeholder credential (no Stackin account or key involved): an empty order, an order without tax ID and an order with a zero total each answered 422; a complete order reached **Issue NFS-e**, which failed before any request because the credential holds no token, and took the failure branch to the alert and the 502 answer.
- **Not executed, no Stackin credential:** a real issuance and its 200 answer, the idempotent repeat of the same order, and the alert posted to a real chat endpoint. Treat those paths as untested until you run them against a homologation connection.
