# LinkedIn token

The site downloads my public LinkedIn posts with the Member Data Portability API (ADR-0018).
It needs an access token, which LinkedIn gives for 60 days. This page is how to make one and
how to renew it.

## The first time: the app

1. Open the LinkedIn Developers site and create an app.
2. When it asks for a company page, choose **Member Data Portability (Member) Default Company**.
   Do not create a new page.
3. In the **Products** tab, ask for **Member Data Portability API (Member)** and accept its terms.
   It is only available to members in the EEA or Switzerland.

## Every 60 days: the token

1. Open the OAuth token tool of the developers site (Docs and tools, OAuth Token Tools).
2. Choose the app and the scope `r_dma_portability_self_serve`, then request the token.
3. Sign in, allow access and copy the token.
4. In the GitHub repository, Settings, Secrets and variables, Actions:
   - Secret `LINKEDIN_TOKEN`: the token.
   - Variable `LINKEDIN_TOKEN_EXPIRES`: the day it expires, as `YYYY-MM-DD`.
5. Run the **Publish site** workflow by hand to check it works.

The token never goes into the repository or into a file.

## What happens when it expires

- Seven days before the date in `LINKEDIN_TOKEN_EXPIRES`, the publish runs show a warning.
- Once it has expired the site keeps the last posts it downloaded. The run is marked as failed,
  so GitHub sends an email.

## Which posts are shown

Only posts whose visibility is public. The run logs how many posts it found for each visibility
and the column names LinkedIn sent, never their text.
