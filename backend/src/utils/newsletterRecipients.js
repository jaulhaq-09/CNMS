/**
 * Builds the MongoDB User query for resolving who receives a newsletter email.
 * Shared between email dispatch and the pre-publish recipient preview endpoint
 * so the preview list always matches actual delivery targets.
 */
function buildNewsletterRecipientQuery(newsletter) {
  const query = { isActive: true };

  if (newsletter?.recipients?.roles?.length) {
    query.$or = [
      { role: { $in: newsletter.recipients.roles } },
      { roles: { $in: newsletter.recipients.roles } },
    ];
  }

  if (newsletter?.recipients?.departments?.length) {
    query.department = { $in: newsletter.recipients.departments };
  }

  return query;
}

module.exports = { buildNewsletterRecipientQuery };
