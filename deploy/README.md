# RouteShare Admin Deployment

GitHub Actions builds the Next.js Admin image and publishes it to GitHub Container Registry (GHCR). AWS Systems Manager (SSM) deploys the published digest to EC2. Admin runs in the `routeshare-admin` Compose project and shares the Backend Docker network.

```mermaid
flowchart LR
    PR["PR to main"] --> Check["Lint, typecheck and verify image build"]
    Main["Push or merge to main"] --> Validate["Validate and check image inputs"]
    Validate -->|"Image inputs changed"| Publish["Build and publish to GHCR"]
    Validate -->|"Docs or host configuration only"| Skip["Skip publish and deploy"]
    Publish -->|"Image digest"| CD["GitHub Actions assumes AWS role via OIDC"]
    CD -->|"SendCommand"| SSM["SSM Run Command · RouteShareDeployAdmin"]
    SSM --> Host["EC2 pulls the digest and updates Admin"]
    Host --> Ready["Compose checks /login"]
    Ready -->|"Command status"| CD
```

1. **Validate and publish.** A PR runs lint, type checking and a container build. A push to `main` publishes when application source, assets, dependencies or build configuration change. A manual run on `main` can also publish. The image is tagged with the commit SHA and the job outputs its registry digest.
2. **Trigger deployment.** The deploy job uses GitHub OIDC and sends the digest as `ImageDigest` to `RouteShareDeployAdmin`. The `production` environment supplies the target EC2 instance ID and IAM role ARN. GitHub Actions records the SSM command ID and waits for its result.
3. **Update Admin.** The SSM Agent invokes `/usr/local/sbin/routeshare-deploy-admin`. The script uses the EC2 instance role to read the `ghcr-pull` SecureString from Parameter Store, authenticates to GHCR and pulls the exact digest. Compose updates the Admin service and checks `/login` on port `3001`.

The host reads Compose from `/etc/routeshare/admin/compose.yml`. Install reviewed changes to Compose or the deploy script on EC2 when those files change. The shared Nginx proxy serves Admin over HTTPS, and the Next.js server calls Backend GraphQL over the Docker network.

Set `AI_USAGE_USD_TO_VND` in the host Compose configuration (VND per USD) to display estimated AI costs in VND. Without a configured rate, nonzero costs are shown as “Chưa quy đổi”.

See the [GitHub Actions workflow](../.github/workflows/ci.yml), [Compose configuration](compose.yml) and [deploy script](deploy.sh).
# Public map configuration

Set repository Actions variable `NEXT_PUBLIC_GOONG_MAPTILES_KEY` to the public
Goong Map Tiles key before building. Both PR validation and published images pass
it as a Docker build argument because Next.js inlines public configuration at
build time. This value is intentionally browser-visible; never use the Backend
`GOONG_API_KEY` (Places/Direction). Restrict the tiles key to approved web origins
in the Goong console. Changing it requires rebuilding the image, not just
restarting the container.
