# Archive the XML of every NF-e your suppliers issue against your company

## Description

Accountants ask for the XML of every purchase NF-e, and the company rarely has them in one place. Every day this workflow asks Stackin to fetch the NF-e that suppliers issued against your CNPJ, downloads the XML of each one not archived yet and uploads it to an archive endpoint you choose.

It remembers the archived access keys, so a document is uploaded once. A key is remembered only after the upload succeeded; failures are retried on the next run and summarised in one alert.

## How it works

1. **Every day at 6**: schedule trigger (adjust the hour and the time zone of the workflow).
2. **Settings** (Edit Fields): `archiveUrl`, `alertUrl`, `listLimit`, `maxPerRun`.
3. **Sync received invoices** then **List received invoices** (Stackin → Received Invoice → Sync, Get Many up to `listLimit`).
4. **Pick keys not archived yet** (Code): drops keys stored in the workflow static data and caps the run at `maxPerRun`.
5. **Download the XML** (Received Invoice → Get XML, binary field `data`).
6. **Upload the XML to the archive**: multipart POST with the file in `file` and the `access_key` field.
7. **Remember archived keys** (Code): stores the key, keeping the last 5000.
8. Failures of steps 5 and 6: **Collect failures**, **Describe the failures**, **Post failure alert**.

## Set up

1. Install the community node (below). Create a **Stackin API** credential with an API key of the company, created in the Stackin dashboard (a key does not expire, which suits a scheduled workflow).
2. Select it on **Sync received invoices**, **List received invoices** and **Download the XML**.
3. Replace `archiveUrl` and `alertUrl` in **Settings**. Raise `listLimit` and `maxPerRun` if you receive many documents a day.
4. Activate the workflow. The memory of archived keys is workflow static data, which n8n saves only for active (production) executions: a manual test run uploads again on the next run.

## Credentials and permissions

- Stackin API key of one company.
- An HTTPS endpoint that accepts `multipart/form-data` with a `file` field; add authentication to that node if it requires it, using an n8n credential, not a value in the node.
- An HTTPS webhook URL for the alert.

## Errors and repeated calls

- A failed download or upload is not remembered, so it is retried on the next run; the alert reports how many.
- Running the workflow twice the same day does not upload a document twice, as long as the first run was active (see Set up, step 4).
- If the archive receives a document and the answer is lost, the next run uploads it again; make the archive endpoint idempotent by `access_key`.

## Limitations

- NF-e received by the company's CNPJ only; other document types are not read.
- The workflow reads at most `listLimit` documents per run.
- If downloads and uploads both fail in one run you get one alert for each step.

## Community node

Package: [`n8n-nodes-stackin`](https://www.npmjs.com/package/n8n-nodes-stackin), version tested: **0.3.1**. Install it from **Settings → Community Nodes** ([installation guide](https://docs.n8n.io/integrations/community-nodes/installation/)). On n8n Cloud only verified community packages can be installed; a self-hosted instance can install any community package.

## Tested with

- n8n 2.50.24 (npm, Node 24.22.3) and `n8n-nodes-stackin` 0.3.1 installed as a community node, on a clean instance.
- The exact `workflow.json` of this folder was imported with the n8n CLI; every parameter and option was checked against the node definitions of 0.3.1, and every connection points to an existing node and output.
- **Not executed, no Stackin credential:** sync, listing, XML download, upload, the archived-key memory and the failure alert were not run. The API key authentication of the node has not been proven against the live service either. Test with a homologation key and a local upload endpoint first.
