import {
  defineCreateObjectAction,
  defineInterface,
  defineLink,
  defineObject,
  defineSharedPropertyType,
} from "@osdk/maker";

const str = () => ({ type: "string" as const });
const int = () => ({ type: "integer" as const });
const dbl = () => ({ type: "double" as const });
const bool = () => ({ type: "boolean" as const });
const ts = () => ({ type: "timestamp" as const });

const oneOf = (values: readonly string[]) => ({
  type: "oneOf" as const,
  oneOf: values.map((value) => ({
    label: value,
    value: { type: "string" as const, string: value },
  })),
});

const reqStr = () => ({ customParameterType: "string" as const, required: true });
const reqInt = () => ({ customParameterType: "integer" as const, required: true });
const reqDbl = () => ({ customParameterType: "double" as const, required: true });
const reqBool = () => ({ customParameterType: "boolean" as const, required: true });
const reqTs = () => ({ customParameterType: "timestamp" as const, required: true });
const reqChoice = (values: readonly string[]) => ({
  customParameterType: "string" as const,
  required: true,
  allowedValues: oneOf(values),
});

export const sptValidationDigest = defineSharedPropertyType({
  apiName: "validationDigest",
  displayName: "Validation Digest",
  type: "string",
  description: "SHA-256 digest binding VALIDATE_ONLY admission to VALIDATE_AND_EXECUTE.",
});
export const sptExecutionMode = defineSharedPropertyType({
  apiName: "executionMode",
  displayName: "Execution Mode",
  type: "string",
  description: "Palantir OSDK governed execution mode.",
});
export const sptEgressPermitted = defineSharedPropertyType({
  apiName: "egressPermitted",
  displayName: "Egress Permitted",
  type: "boolean",
  description: "Green-Cross ADR-2608130100 egress posture (false by default).",
});
export const sptGovernanceStatus = defineSharedPropertyType({
  apiName: "governanceStatus",
  displayName: "Governance Status",
  type: "string",
  description: "Fail-closed OSDK governance state.",
});

export const domainGovernedArtifact = defineInterface({
  apiName: "DomainGovernedArtifact",
  displayName: "DomainGovernedArtifact",
  description: "Common governed interface for network-awai/app-kms under ADR-2608130100 and ADR-0093.",
  properties: {
    validationDigest: sptValidationDigest,
    executionMode: sptExecutionMode,
    egressPermitted: sptEgressPermitted,
    governanceStatus: sptGovernanceStatus,
  },
});

const interfaceMapping = [
  {
    implements: domainGovernedArtifact,
    propertyMapping: [
      { interfaceProperty: "validationDigest", mapsTo: "validationDigest" },
      { interfaceProperty: "executionMode", mapsTo: "executionMode" },
      { interfaceProperty: "egressPermitted", mapsTo: "egressPermitted" },
      { interfaceProperty: "governanceStatus", mapsTo: "governanceStatus" },
    ],
  },
];

export const objAccessPolicy = defineObject({
  apiName: "AccessPolicy",
  displayName: "Access Policy",
  pluralDisplayName: "Access Policys",
  description: "A signed ES256 JWT policy that authorizes specific DIDs to read a kagitaba:// resource pattern. Identified by its deterministic policy CID (kms-sha256-<hex>).",
  primaryKeyPropertyApiName: "policyCid",
  titlePropertyApiName: "policyCid",
  implementsInterfaces: interfaceMapping,
  properties: {
    policyCid: str(),
    resourcePattern: str(),
    issuerDid: str(),
    isRevoked: bool(),
    isSuperseded: bool(),
    issuedAt: ts(),
    supersededByCid: str(),
    versionCid: str(),
    entryId: str(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objKeychainItem = defineObject({
  apiName: "KeychainItem",
  displayName: "Keychain Item",
  pluralDisplayName: "Keychain Items",
  description: "A kagitaba keychain item whose access is governed by one or more AccessPolicy objects.",
  primaryKeyPropertyApiName: "itemId",
  titlePropertyApiName: "itemId",
  implementsInterfaces: interfaceMapping,
  properties: {
    itemId: str(),
    resourceUri: str(),
    ownerDid: str(),
    isActive: bool(),
    policyCid: str(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objRecipientDid = defineObject({
  apiName: "RecipientDid",
  displayName: "Recipient DID",
  pluralDisplayName: "Recipient DIDs",
  description: "A decentralized identifier (DID) authorized to read a kagitaba:// resource under an active AccessPolicy.",
  primaryKeyPropertyApiName: "did",
  titlePropertyApiName: "did",
  implementsInterfaces: interfaceMapping,
  properties: {
    did: str(),
    didMethod: str(),
    firstAuthorizedAt: ts(),
    isRevoked: bool(),
    policyCid: str(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objPolicyVersion = defineObject({
  apiName: "PolicyVersion",
  displayName: "Policy Version",
  pluralDisplayName: "Policy Versions",
  description: "A specific version in the immutable version chain of an AccessPolicy, linked via supersededBy relationships.",
  primaryKeyPropertyApiName: "versionCid",
  titlePropertyApiName: "versionCid",
  implementsInterfaces: interfaceMapping,
  properties: {
    versionCid: str(),
    parentCid: str(),
    changeType: str(),
    createdByDid: str(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objSigningKey = defineObject({
  apiName: "SigningKey",
  displayName: "Signing Key",
  pluralDisplayName: "Signing Keys",
  description: "The ECDSA P-256 private key held as a Worker secret, used to sign access policy JWTs. Public key is exported for the DID document.",
  primaryKeyPropertyApiName: "keyId",
  titlePropertyApiName: "keyId",
  implementsInterfaces: interfaceMapping,
  properties: {
    keyId: str(),
    keyAlgorithm: str(),
    keyFormat: str(),
    isPubliclyExported: bool(),
    rotatedAt: ts(),
    policyCid: str(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objPolicyJournalEntry = defineObject({
  apiName: "PolicyJournalEntry",
  displayName: "Policy Journal Entry",
  pluralDisplayName: "Policy Journal Entrys",
  description: "An append-only journal entry recording a mutation event (add, remove, revoke) against an AccessPolicy for audit and migration verification.",
  primaryKeyPropertyApiName: "entryId",
  titlePropertyApiName: "entryId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entryId: str(),
    eventType: str(),
    affectedPolicyCid: str(),
    actorDid: str(),
    occurredAt: ts(),
    isVerified: bool(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const linkGovernsAccess = defineLink({
  apiName: "governsAccess",
  one: {
    object: objAccessPolicy,
    metadata: {
      apiName: "governedItems",
      displayName: "governedItems",
      pluralDisplayName: "governedItems",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objKeychainItem,
    metadata: {
      apiName: "governingPolicies",
      displayName: "governingPolicies",
      pluralDisplayName: "governingPolicies",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "policyCid",
});

export const linkAuthorizesRecipient = defineLink({
  apiName: "authorizesRecipient",
  one: {
    object: objAccessPolicy,
    metadata: {
      apiName: "authorizedRecipients",
      displayName: "authorizedRecipients",
      pluralDisplayName: "authorizedRecipients",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objRecipientDid,
    metadata: {
      apiName: "authorizingPolicies",
      displayName: "authorizingPolicies",
      pluralDisplayName: "authorizingPolicies",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "policyCid",
});

export const linkVersionChain = defineLink({
  apiName: "versionChain",
  one: {
    object: objPolicyVersion,
    metadata: {
      apiName: "versionedPolicies",
      displayName: "versionedPolicies",
      pluralDisplayName: "versionedPolicies",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objAccessPolicy,
    metadata: {
      apiName: "version",
      displayName: "version",
      pluralDisplayName: "version",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "versionCid",
});

export const linkSignedBy = defineLink({
  apiName: "signedBy",
  one: {
    object: objAccessPolicy,
    metadata: {
      apiName: "signedPolicies",
      displayName: "signedPolicies",
      pluralDisplayName: "signedPolicies",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objSigningKey,
    metadata: {
      apiName: "signingKey",
      displayName: "signingKey",
      pluralDisplayName: "signingKey",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "policyCid",
});

export const linkRecordsEvent = defineLink({
  apiName: "recordsEvent",
  one: {
    object: objPolicyJournalEntry,
    metadata: {
      apiName: "journalEntries",
      displayName: "journalEntries",
      pluralDisplayName: "journalEntries",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objAccessPolicy,
    metadata: {
      apiName: "journalEntry",
      displayName: "journalEntry",
      pluralDisplayName: "journalEntry",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entryId",
});

export const actionIssueAccessPolicy = defineCreateObjectAction({
  objectType: objAccessPolicy,
  apiName: "issue-access-policy",
  displayName: "Issue Access Policy",
  description: "Issue a new signed ES256 JWT access policy granting specified DIDs read access to a kagitaba:// resource pattern. Computes the deterministic policy CID and marks any existing head",
  status: "active",
  parameterConfiguration: {
    policyCid: reqStr(),
    resourcePattern: reqStr(),
    issuerDid: reqStr(),
    isRevoked: reqBool(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionAddRecipient = defineCreateObjectAction({
  objectType: objAccessPolicy,
  apiName: "add-recipient",
  displayName: "Add Recipient",
  description: "Add a new DID recipient to an active access policy, creating a new policy version with a new CID and marking the old head as supersededBy.",
  status: "active",
  parameterConfiguration: {
    policyCid: reqStr(),
    resourcePattern: reqStr(),
    issuerDid: reqStr(),
    isRevoked: reqBool(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionRemoveRecipient = defineCreateObjectAction({
  objectType: objAccessPolicy,
  apiName: "remove-recipient",
  displayName: "Remove Recipient",
  description: "Remove a DID recipient from an active access policy, creating a new policy version. Rejected if the policy head is revoked.",
  status: "active",
  parameterConfiguration: {
    policyCid: reqStr(),
    resourcePattern: reqStr(),
    issuerDid: reqStr(),
    isRevoked: reqBool(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionRevokeAccessPolicy = defineCreateObjectAction({
  objectType: objAccessPolicy,
  apiName: "revoke-access-policy",
  displayName: "Revoke Access Policy",
  description: "Tombstone an access policy, preventing further mutations. Revoked heads reject addRecipient and removeRecipient operations.",
  status: "active",
  parameterConfiguration: {
    policyCid: reqStr(),
    resourcePattern: reqStr(),
    issuerDid: reqStr(),
    isRevoked: reqBool(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionRegisterKeychainItem = defineCreateObjectAction({
  objectType: objKeychainItem,
  apiName: "register-keychain-item",
  displayName: "Register Keychain Item",
  description: "Register a new kagitaba keychain item and associate it with an initial access policy governing its resource URI.",
  status: "active",
  parameterConfiguration: {
    itemId: reqStr(),
    resourceUri: reqStr(),
    ownerDid: reqStr(),
    isActive: reqBool(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionVerifyJournalEntry = defineCreateObjectAction({
  objectType: objPolicyJournalEntry,
  apiName: "verify-journal-entry",
  displayName: "Verify Journal Entry",
  description: "Verify a journal entry against the legacy snapshot using the verify-legacy-snapshot tool to ensure append-only migration integrity.",
  status: "active",
  parameterConfiguration: {
    entryId: reqStr(),
    eventType: reqStr(),
    affectedPolicyCid: reqStr(),
    actorDid: reqStr(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});
