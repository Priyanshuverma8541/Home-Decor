# Archana portfolio

The portfolio is part of the Savitri Livings frontend, API and Admin. It does not need its own server or database.

- Public page: `/portfolio/archana`
- Admin editor: `/archana-portfolio`
- API base: `/api/archana-portfolio`

Open **Archana Portfolio** under **Content & experience** in Admin. Edit the profile, education, experience, skills and projects, then choose **Save draft** or **Publish**. Publishing saves the current editor contents and updates the public page. Enquiries from the contact form appear in the **Enquiries** tab.

Contact details and education scores are hidden until their respective public options are selected and published. Add an approved portrait or resume URL in the profile editor. Case studies marked illustrative use schematic models; a project can also reference an approved GLB URL.

The portfolio assistant and role comparison use the provider configured in Savitri Livings AI. Configure a working provider in the existing backend before using those features. The published portfolio remains available if the assistant is unavailable.

The frontend uses lazy loaded 3D views with a drawing fallback when WebGL is unavailable, and respects reduced motion preferences. The normal Savitri frontend, Admin and backend deployment pipelines serve the new routes.
