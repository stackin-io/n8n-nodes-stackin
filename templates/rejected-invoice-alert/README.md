# Alert your team when an invoice is rejected, with the reason and what to change

## Description

When a tax authority refuses an NF-e or NFS-e, the issuer usually sees a code and a terse message. This workflow starts on Stackin's `invoice.rejected` event, reads the plain-language explanation of that rejection (**Invoice → Explain Rejection**) and posts one chat message with the document, the code, the reason, the steps and the suggested actions, so the person who issues invoices knows what to change.

If the explanation cannot be read, it still posts the document and its external reference, so no rejection goes unnoticed.

## How it works

1. **Stackin Trigger** on `invoice.rejected`. The trigger registers its own webhook in Stackin when the workflow is activated and removes it when it is deactivated; every delivery is signature-checked.
2. **Settings** (Edit Fields): `alertUrl`.
3. **Explain the rejection** (Stackin → Invoice → Explain Rejection) for `data.invoice_id`.
4. Success: **Compose message with the explanation**. Error output: **Compose message without the explanation**.
5. **Post alert** sends `{"text": "..."}` to `alertUrl`.

## Set up

1. Install the community node (below) and add a **Stackin OAuth2 API** credential (Connect, choose company and environment).
2. Select the credential on **Stackin Trigger** and **Explain the rejection**.
3. Replace `alertUrl` in **Settings**.
4. Activate the workflow. Your n8n instance must be reachable over HTTPS from the internet; Stackin does not deliver to private addresses.

## Credentials and permissions

- Stackin OAuth2 API with permission to manage webhooks and read invoices (the default connection scopes). A homologation connection only receives homologation events.
- An HTTPS webhook URL for alerts that accepts a JSON `text` field.

## Errors and repeated calls

- If **Explain Rejection** fails, the fallback message is posted instead.
- If the alert post fails, the execution fails and shows in n8n's execution list.
- A delivery repeated by Stackin produces a second message; the template does not deduplicate.

## Limitations

- One chat destination, one message per event. The text is in English, as returned by Stackin.
- Only rejected invoices are handled; `invoice.authorized`, `invoice.cancelled` and `invoice.corrected` are other events of the same trigger.

## Community node

Package: [`n8n-nodes-stackin`](https://www.npmjs.com/package/n8n-nodes-stackin), version tested: **0.3.1**. Install it from **Settings → Community Nodes** ([installation guide](https://docs.n8n.io/integrations/community-nodes/installation/)). On n8n Cloud only verified community packages can be installed; a self-hosted instance can install any community package.

## Tested with

- n8n 2.50.24 (npm, Node 24.22.3) and `n8n-nodes-stackin` 0.3.1 installed as a community node, on a clean instance.
- The exact `workflow.json` of this folder was imported with the n8n CLI; every parameter and option was checked against the node definitions of 0.3.1, and every connection points to an existing node and output.
- **Not executed, no Stackin credential:** the trigger needs a credential to register its webhook and an HTTPS address reachable by Stackin, so no event, explanation or alert was run. Run it against a homologation connection and reject a test NF-e before relying on it.
