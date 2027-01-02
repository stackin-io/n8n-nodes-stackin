# Workflow templates

Importable n8n workflows built on the [`n8n-nodes-stackin`](https://www.npmjs.com/package/n8n-nodes-stackin) community node. Each folder has the `workflow.json`, an image of the workflow and a `README.md` with the description, setup, credentials, limits and what was tested.

| Template | What it solves |
|---|---|
| [`paid-order-to-invoice`](paid-order-to-invoice) | A paid order becomes an NFS-e, without issuing twice for the same order, with an alert when Stackin refuses it |
| [`rejected-invoice-alert`](rejected-invoice-alert) | A rejected invoice becomes a chat message with the reason and what to change |
| [`received-invoice-xml-archive`](received-invoice-xml-archive) | The XML of every NF-e received from suppliers is uploaded once to your archive |
| [`nfe-pre-issue-check`](nfe-pre-issue-check) | An NF-e draft is checked (CNPJ, NCM, CFOP, dry-run validation) before issuing |

To use one: **Workflows → Import from file**, then pick your Stackin credential on every Stackin node and replace the placeholders in the **Settings** node.
