# Check an NF-e draft before issuing: recipient CNPJ, NCM, CFOP and a dry-run validation

## Description

A refused NF-e costs a correction cycle. Send the draft to this workflow before issuing it: it looks the recipient CNPJ up in the taxpayer registry, checks that every NCM and CFOP of the draft exists in the fiscal reference, and runs Stackin's **Validate** operation, which applies every check of an issuance without sending anything to the tax authority. It answers one JSON report with `ready`, the list of `problems`, the registered name of the recipient and the validation warnings.

## How it works

1. **Receive NF-e draft**: webhook, POST. Body shape in the sticky note.
2. **Normalize the draft** (Edit Fields): strips punctuation from the tax ID.
3. **Draft has a tax ID and lines?**: otherwise **Answer 422 for unusable draft**.
4. **Split lines**, **Check NCM**, **Check CFOP** (Stackin → Reference Data → Get Fiscal Code); a code that does not exist becomes a problem instead of stopping the run.
5. **Summarize the code checks** (Code), **Look up the recipient** (Get Taxpayer), **Dry-run validation** (Invoice → Validate).
6. **Build the report** (Code) and **Answer with the report**.

## Set up

1. Install the community node (below) and add a **Stackin OAuth2 API** credential (Connect, choose company and environment).
2. Select it on the four Stackin nodes.
3. Activate the workflow and post drafts to the Production URL of **Receive NF-e draft**.

Example call (synthetic data):

```bash
curl -X POST "$N8N_WEBHOOK_URL" -H "Content-Type: application/json" -d '{"customer":{"name":"Example Customer Ltda","tax_id":"00.000.000/0001-91","email":"customer@example.com","address":{"street":"Rua Exemplo","number":"100","neighborhood":"Centro","city":"Florianopolis","state":"SC","zip_code":"88000000"}},"lines":[{"description":"Sample product","quantity":2,"unit_price":25.5,"ncm":"22030000","cfop":"5102"}]}'
```

## Credentials and permissions

Stackin OAuth2 API (or API key) of the issuing company. Nothing is issued by this workflow: reference lookups are reads and Validate sends no document to the authority.

## Errors and repeated calls

- A failed lookup or validation becomes an entry in `problems`; the report is still returned with status 200. A code the reference does not know (HTTP 404) is reported as not found, any other failure as "could not be checked" with its message.
- Posting the same draft twice repeats the lookups and issues nothing.

## Limitations

- NF-e (goods) only. Lines carry `description`, `quantity`, `unit_price`, `ncm` and `cfop`; to check more fields, extend **Additional Body (JSON)** on **Dry-run validation**.
- The CNPJ lookup result is ignored for a CPF recipient.
- A draft that passes is not a guarantee of authorization; the authority decides at issuance.

## Community node

Package: [`n8n-nodes-stackin`](https://www.npmjs.com/package/n8n-nodes-stackin), version tested: **0.3.1**. Install it from **Settings → Community Nodes** ([installation guide](https://docs.n8n.io/integrations/community-nodes/installation/)). On n8n Cloud only verified community packages can be installed; a self-hosted instance can install any community package.

## Tested with

- n8n 2.50.24 (npm, Node 24.22.3) and `n8n-nodes-stackin` 0.3.1 installed as a community node, on a clean instance.
- The exact `workflow.json` of this folder was imported with the n8n CLI; n8n resolved the Stackin nodes, every parameter and option was checked against the node definitions of 0.3.1, and every connection points to an existing node and output.
- Executed with a placeholder credential (no Stackin account or key involved): a draft without lines and an empty body answered 422; a complete draft ran through both code nodes and returned a 200 report with `ready: false` and one problem per lookup that could not be made.
- **Not executed, no Stackin credential:** real NCM, CFOP and CNPJ lookups, the dry-run validation result, and a draft that comes back `ready: true`. Run it against a homologation connection with a valid and an invalid code before relying on it.
