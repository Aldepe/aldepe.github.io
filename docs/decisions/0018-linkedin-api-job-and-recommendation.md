# ADR-0018: LinkedIn posts through the official API, what I'm looking for, and the first recommendation

- **Status:** Accepted. Replaces the "where the posts come from" part of ADR-0017.
- **Date:** 2026-12-22

## LinkedIn posts

The posts must stay up to date with nothing to hand over by hand. LinkedIn's Member Data Portability
API lets a member in the EEA or Switzerland download their own data, posts included, from an app of
their own, without partner approval.

| Option | For | Against |
|---|---|---|
| **Official API, daily job** | **Automatic; allowed by LinkedIn.** | **The access token lasts 60 days and LinkedIn gives no long-lived one, so it has to be renewed by hand (about 2 minutes).** |
| Reading the LinkedIn website | No token. | Against LinkedIn's terms, breaks when the page changes, can get the account blocked. |
| Data export (Shares.csv) | No token. | Manual every time. |

**Decision:** a scheduled GitHub Actions job asks the API for the post domains of the member snapshot
(`MEMBER_SHARE_INFO`, with `RICH_MEDIA` for the pictures) and publishes only posts whose visibility is
public. The token lives only in a GitHub secret. A few days before it expires the job warns me; if it
has expired, the site keeps the last posts it downloaded. The Shares.csv import stays as a fallback.

## What I'm looking for

- Remote, hybrid or on site.
- Backend Java, BPM / IBM BAW, and open to other development roles.
- Available now (shown in yellow, ADR-0015).
- Barcelona, anywhere in Spain or abroad, and willing to move.

## Recommendations

The first one is a signed letter from Salvador Cobrero Jiménez, Delivery Manager Spain at BABEL. The
window shows two or three sentences with his name, role and company, and a button to read the full
letter. He agreed to the letter being published. His ID, phone and email are blurred: the published PDF
is a picture of the page, with no text or signature data left inside.

## About me

The photo is the one on a mountain path, not the CV photo.

## How the posts job works (added later)

- The publish workflow downloads the posts before exporting the site. The posts file sits next to
  the GitHub copy in the cache, so a failed download keeps the last good posts.
- The API rows have the same columns as Shares.csv, so both sources share the code that reads them.
  Without a token the import still reads Shares.csv.
- The warning before expiry needs the expiry day in a repository variable, because the token
  itself does not say it. After expiry a separate job fails, which makes GitHub send an email.
- Renewing the token: [docs/linkedin-token.md](../linkedin-token.md).
