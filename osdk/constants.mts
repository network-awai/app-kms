export const REPO_FULL_NAME = "network-awai/app-kms" as const;
export const ONTOLOGY_RID = "ri.ontology.main.ontology.network-awai-app-kms-v1" as const;
export const ONTOLOGY_NAMESPACE = "network.awai.kagitabakms" as const;
export const ONTOLOGY_API_NAME = "networkAwaiAppKms" as const;
export const ONTOLOGY_DISPLAY_NAME = "Kagitaba KMS Ontology" as const;
export const ONTOLOGY_SUMMARY = "Ontology for the hosted KMS service that issues, versions, and revokes signed ES256 JWT access policies authorizing DIDs to read kagitaba:// resource patterns." as const;
export const INTERFACE_API_NAME = "DomainGovernedArtifact" as const;
export const SDK_PACKAGE_NAME = "@itonami/kagitaba-kms-osdk/1" as const;
export const GREEN_CROSS_ADR = "ADR-2608130100" as const;
export const CREDENTIAL_CARDS_ADR = "ADR-0093" as const;
export const RESERVED_YATAVERSE_PORT = 8788 as const;

export const EXECUTION_MODES = ["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"] as const;
export type ExecutionMode = (typeof EXECUTION_MODES)[number];

export const GOVERNANCE_STATUSES = ["admitted", "passed", "recorded", "blocked"] as const;
export type GovernanceStatus = (typeof GOVERNANCE_STATUSES)[number];

export const OBJECT_TYPE_PRIMARY_KEYS = {
  "AccessPolicy": "policyCid",
  "KeychainItem": "itemId",
  "RecipientDid": "did",
  "PolicyVersion": "versionCid",
  "SigningKey": "keyId",
  "PolicyJournalEntry": "entryId"
} as const;
export const ACTION_BINDINGS = {
  "issue-access-policy": {
    "objectType": "AccessPolicy",
    "primaryKey": "policyCid"
  },
  "add-recipient": {
    "objectType": "AccessPolicy",
    "primaryKey": "policyCid"
  },
  "remove-recipient": {
    "objectType": "AccessPolicy",
    "primaryKey": "policyCid"
  },
  "revoke-access-policy": {
    "objectType": "AccessPolicy",
    "primaryKey": "policyCid"
  },
  "register-keychain-item": {
    "objectType": "KeychainItem",
    "primaryKey": "itemId"
  },
  "verify-journal-entry": {
    "objectType": "PolicyJournalEntry",
    "primaryKey": "entryId"
  }
} as const;
export type ActionApiName = keyof typeof ACTION_BINDINGS;
