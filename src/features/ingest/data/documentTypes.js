/**
 * User-facing catalogue of ingestion templates.
 *
 * Kept as plain data so the guide and the upload selector stay in sync. The
 * extraction details mirror the backend prompts; approval outcomes mirror the
 * downstream listeners in teams-service and competitions-service.
 */
export const DOCUMENT_TYPE_GUIDE = [
  {
    type: "ACADEMY",
    slug: "academy",
    icon: "🎓",
    purposeKey: "ingest.help.academy.purpose",
    extractsKey: "ingest.help.academy.extracts",
    approvalKey: "ingest.help.academy.approval",
    tipKey: "ingest.help.academy.tip",
  },
  {
    type: "PLAYER_CV",
    slug: "playerCv",
    icon: "⚽",
    purposeKey: "ingest.help.playerCv.purpose",
    extractsKey: "ingest.help.playerCv.extracts",
    approvalKey: "ingest.help.playerCv.approval",
    tipKey: "ingest.help.playerCv.tip",
  },
  {
    type: "SQUAD_LIST",
    slug: "squadList",
    icon: "📋",
    purposeKey: "ingest.help.squadList.purpose",
    extractsKey: "ingest.help.squadList.extracts",
    approvalKey: "ingest.help.squadList.approval",
    tipKey: "ingest.help.squadList.tip",
  },
  {
    type: "MATCH_SHEET",
    slug: "matchSheet",
    icon: "📝",
    purposeKey: "ingest.help.matchSheet.purpose",
    extractsKey: "ingest.help.matchSheet.extracts",
    approvalKey: "ingest.help.matchSheet.approval",
    tipKey: "ingest.help.matchSheet.tip",
  },
  {
    type: "REFEREE_APPOINTMENT",
    slug: "refereeAppointment",
    icon: "🟨",
    purposeKey: "ingest.help.refereeAppointment.purpose",
    extractsKey: "ingest.help.refereeAppointment.extracts",
    approvalKey: "ingest.help.refereeAppointment.approval",
    tipKey: "ingest.help.refereeAppointment.tip",
  },
  {
    type: "REFEREE_LIST",
    slug: "refereeList",
    icon: "👥",
    purposeKey: "ingest.help.refereeList.purpose",
    extractsKey: "ingest.help.refereeList.extracts",
    approvalKey: "ingest.help.refereeList.approval",
    tipKey: "ingest.help.refereeList.tip",
  },
  {
    type: "REFEREE_EVALUATION",
    slug: "refereeEvaluation",
    icon: "📊",
    purposeKey: "ingest.help.refereeEvaluation.purpose",
    extractsKey: "ingest.help.refereeEvaluation.extracts",
    approvalKey: "ingest.help.refereeEvaluation.approval",
    tipKey: "ingest.help.refereeEvaluation.tip",
  },
  {
    type: "COACH_PROFILE",
    slug: "coachProfile",
    icon: "🧑‍💼",
    purposeKey: "ingest.help.coachProfile.purpose",
    extractsKey: "ingest.help.coachProfile.extracts",
    approvalKey: "ingest.help.coachProfile.approval",
    tipKey: "ingest.help.coachProfile.tip",
  },
  {
    type: "REFEREE_PROFILE",
    slug: "refereeProfile",
    icon: "🪪",
    purposeKey: "ingest.help.refereeProfile.purpose",
    extractsKey: "ingest.help.refereeProfile.extracts",
    approvalKey: "ingest.help.refereeProfile.approval",
    tipKey: "ingest.help.refereeProfile.tip",
  },
  {
    type: "TRANSFER_DOC",
    slug: "transferDoc",
    icon: "🔁",
    purposeKey: "ingest.help.transferDoc.purpose",
    extractsKey: "ingest.help.transferDoc.extracts",
    approvalKey: "ingest.help.transferDoc.approval",
    tipKey: "ingest.help.transferDoc.tip",
  },
  {
    type: "UNCLASSIFIED",
    slug: "unclassified",
    icon: "❓",
    uploadable: false,
    purposeKey: "ingest.help.unclassified.purpose",
    extractsKey: "ingest.help.unclassified.extracts",
    approvalKey: "ingest.help.unclassified.approval",
    tipKey: "ingest.help.unclassified.tip",
  },
];

export const DOCUMENT_TYPE_BY_VALUE = Object.fromEntries(
  DOCUMENT_TYPE_GUIDE.map((item) => [item.type, item]),
);
