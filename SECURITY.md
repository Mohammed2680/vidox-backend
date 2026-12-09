# Security policy

Never commit `YOUTUBE_API_KEY`, `COBALT_API_KEY`, cookies, session data, or production URLs containing credentials. Use Secret Manager or deployment environment variables.

The public resolver accepts only public YouTube and Facebook hostnames. It does not accept cookies or login credentials and must not be used to bypass CAPTCHA, DRM, authentication, or access controls.

Report security issues privately to the repository owner instead of opening a public issue.
