# Certificates

Certificate files are displayed by the Quefolio Certificates page through `manifest.json`.

## Add a certificate

1. Add the original file to this directory.
2. Add one object to the `certificates` array in `manifest.json`.
3. Commit both the asset and manifest update.

Supported media types are PNG, JPEG, WebP, and PDF. Use the matching MIME type in `mediaType`.

Each record requires a unique lowercase `id`, `title`, `award`, `program`, `issuer`, `eventDate` in `YYYY-MM-DD` format, `file`, `mediaType`, and descriptive `alt` text. `location` and `reference` are optional.

Only enter details that appear on the original certificate. Use the printed event date when the document labels it as an event date, rather than describing it as an issue date. The page sorts records newest first and creates the preview, full-size viewer, and original-file download from the manifest.
