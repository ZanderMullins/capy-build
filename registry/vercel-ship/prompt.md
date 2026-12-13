# Vercel ship

1. Run the production build and fix anything that breaks.
2. Run the test suite; do not deploy on red.
3. Deploy a preview with `vercel --token "$VERCEL_TOKEN"` and read the returned URL.
4. Smoke-test the preview and reply with the URL plus what you checked.
