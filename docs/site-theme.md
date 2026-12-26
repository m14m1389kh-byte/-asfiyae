# Site theme customization

The public site theme is stored in the private `SECURITY_KV` namespace and served through the Worker API.

## Administrator permissions

- `site:theme`: open the theme editor and publish color changes.
- `assistant:knowledge`: view the knowledge status and upload a replacement Markdown knowledge file.

These permissions are independent of portfolio permissions. The Worker checks them server-side. The primary administrator retains all permissions and can grant or revoke them for other administrators.

## Color tokens

The theme editor stores separate palettes for light and dark modes. Each palette contains:

| Field | Purpose |
| --- | --- |
| `primary` | Main accent and primary buttons |
| `primaryHover` | Hover state for primary actions |
| `primarySoft` | Soft accent surfaces |
| `bg` | Page background |
| `surface` | Cards and elevated surfaces |
| `subtle` | Low-emphasis surfaces |
| `border` | Dividers and outlines |
| `text` | Main text |
| `muted` | Secondary text |

All values must be six-digit hexadecimal colors (for example, `#2563eb`). Invalid or incomplete palettes are rejected by the Worker.

## API

- `GET /api/site/theme`: public, read-only endpoint used by the site to load the current palette.
- `PUT /api/site/theme`: requires an authenticated administrator with `site:theme`; validates and stores both palettes in KV.

The public site applies the selected palette through CSS custom properties. The existing light/dark mode switch remains a visitor preference and selects the corresponding saved palette.

## Publishing

In the management panel, open **شخصی‌سازی تم**, adjust the light and dark colors, review the live preview, and select **ذخیره و انتشار تم**. **بازگردانی مقادیر پیش‌فرض** only resets the editor preview; it does not publish until the save action is used.
