import {
  type InterfaceType,
  type ObjectType,
  OntologyEntityTypeEnum,
  defineCreateObjectAction,
  defineLink,
  defineObject,
  importOntologyEntity,
  importSharedPropertyType,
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

// Canonical SharedPropertyTypes imported from com-junkawasaki/west-manifest governance-core (zero local duplication)
export const sptValidationDigest = importSharedPropertyType({
  apiName: "validationDigest",
  packageName: "gov",
  typeHint: "string",
});
export const sptExecutionMode = importSharedPropertyType({
  apiName: "executionMode",
  packageName: "gov",
  typeHint: "string",
});
export const sptEgressPermitted = importSharedPropertyType({
  apiName: "egressPermitted",
  packageName: "gov",
  typeHint: "boolean",
});
export const sptGovernanceStatus = importSharedPropertyType({
  apiName: "governanceStatus",
  packageName: "gov",
  typeHint: "string",
});

// Canonical InterfaceType imported from west-manifest.governance-core
export const extDomainGovernedArtifact = {
  __type: OntologyEntityTypeEnum.INTERFACE_TYPE,
  apiName: "gov.DomainGovernedArtifact",
  displayMetadata: {
    displayName: "DomainGovernedArtifact",
    description: "Canonical governed artifact interface imported from west-manifest governance-core.",
  },
  status: { type: "active" as const },
  extendsInterfaces: [],
  links: [],
  propertiesV2: {
    "gov.validationDigest": { required: true, sharedPropertyType: sptValidationDigest },
    "gov.executionMode": { required: true, sharedPropertyType: sptExecutionMode },
    "gov.egressPermitted": { required: true, sharedPropertyType: sptEgressPermitted },
    "gov.governanceStatus": { required: true, sharedPropertyType: sptGovernanceStatus },
  },
  propertiesV3: {
    "gov.validationDigest": { required: true, sharedPropertyType: sptValidationDigest },
    "gov.executionMode": { required: true, sharedPropertyType: sptExecutionMode },
    "gov.egressPermitted": { required: true, sharedPropertyType: sptEgressPermitted },
    "gov.governanceStatus": { required: true, sharedPropertyType: sptGovernanceStatus },
  },
} as const;
importOntologyEntity(extDomainGovernedArtifact as unknown as Parameters<typeof importOntologyEntity>[0]);

// Canonical parent ObjectTypes imported for cross-ontology defineLink
export const extRepositoryAnchor = {
  __type: OntologyEntityTypeEnum.OBJECT_TYPE,
  apiName: "gov.RepositoryAnchor",
  displayName: "Repository Anchor",
  pluralDisplayName: "Repository Anchors",
  primaryKeyPropertyApiName: "repoId",
  titlePropertyApiName: "repoId",
  properties: [
    { apiName: "repoId", type: "string", displayName: "Repository ID" },
    { apiName: "org", type: "string", displayName: "Owned Organization" },
    { apiName: "verificationState", type: "string", displayName: "Verification State" },
  ],
} as const;
importOntologyEntity(extRepositoryAnchor as unknown as Parameters<typeof importOntologyEntity>[0]);

export const extCanonicalParent = {
  __type: OntologyEntityTypeEnum.OBJECT_TYPE,
  apiName: "oac.SekaiShushuDomain",
  displayName: "Sekai Shushu Domain",
  pluralDisplayName: "Sekai Shushu Domains",
  primaryKeyPropertyApiName: "domainId",
  titlePropertyApiName: "domainId",
  properties: [
    { apiName: "domainId", type: "string", displayName: "Canonical Parent ID" },
    { apiName: "canonicalCode", type: "string", displayName: "Canonical Code" },
  ],
} as const;
importOntologyEntity(extCanonicalParent as unknown as Parameters<typeof importOntologyEntity>[0]);

const interfaceMapping = [
  {
    implements: extDomainGovernedArtifact as unknown as InterfaceType,
    propertyMapping: [
      { interfaceProperty: "gov.validationDigest", mapsTo: "validationDigest" },
      { interfaceProperty: "gov.executionMode", mapsTo: "executionMode" },
      { interfaceProperty: "gov.egressPermitted", mapsTo: "egressPermitted" },
      { interfaceProperty: "gov.governanceStatus", mapsTo: "governanceStatus" },
    ],
  },
];

export const objAccessPolicy = defineObject({
  apiName: "AccessPolicy",
  displayName: "Access Policy",
  pluralDisplayName: "Access Policys",
  description: "An immutable signed access policy (ES256 JWT) authorizing specific DIDs to read a kagitaba:// resource pattern.",
  primaryKeyPropertyApiName: "policyCid",
  titlePropertyApiName: "policyCid",
  implementsInterfaces: interfaceMapping,
  properties: {
    policyCid: str(),
    resourcePattern: str(),
    issuerDid: str(),
    issuedAt: ts(),
    isRevoked: bool(),
    supersededByCid: str(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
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
    registeredAt: ts(),
    isActive: bool(),
    policyCid: str(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objPolicyVersion = defineObject({
  apiName: "PolicyVersion",
  displayName: "Policy Version",
  pluralDisplayName: "Policy Versions",
  description: "A specific version in the append-only policy version chain, linked to its predecessor and successor.",
  primaryKeyPropertyApiName: "versionCid",
  titlePropertyApiName: "versionCid",
  implementsInterfaces: interfaceMapping,
  properties: {
    versionCid: str(),
    sequenceNumber: int(),
    isHead: bool(),
    statusLabel: str(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objRecipientDid = defineObject({
  apiName: "RecipientDid",
  displayName: "Recipient DID",
  pluralDisplayName: "Recipient DIDs",
  description: "A decentralized identifier (DID) authorized to access a keychain item under an active access policy.",
  primaryKeyPropertyApiName: "didId",
  titlePropertyApiName: "didId",
  implementsInterfaces: interfaceMapping,
  properties: {
    didId: str(),
    didMethod: str(),
    firstAuthorizedAt: ts(),
    isRemoved: bool(),
    policyCid: str(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objSigningKey = defineObject({
  apiName: "SigningKey",
  displayName: "Signing Key",
  pluralDisplayName: "Signing Keys",
  description: "The ECDSA P-256 public key used to sign access policies, published in the issuer DID document.",
  primaryKeyPropertyApiName: "keyId",
  titlePropertyApiName: "keyId",
  implementsInterfaces: interfaceMapping,
  properties: {
    keyId: str(),
    keyType: str(),
    algorithm: str(),
    publishedAt: ts(),
    isValid: bool(),
    policyCid: str(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objPolicyJournalEntry = defineObject({
  apiName: "PolicyJournalEntry",
  displayName: "Policy Journal Entry",
  pluralDisplayName: "Policy Journal Entrys",
  description: "An append-only journal entry recording a state transition in the policy lifecycle for audit and replay purposes.",
  primaryKeyPropertyApiName: "entryId",
  titlePropertyApiName: "entryId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entryId: str(),
    eventType: str(),
    affectedCid: str(),
    recordedAt: ts(),
    isVerified: bool(),
    policyCid: str(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const linkGovernsKeychainItem = defineLink({
  apiName: "governsKeychainItem",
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

export const linkSignedBySigningKey = defineLink({
  apiName: "signedBySigningKey",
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

export const linkRecordsJournalEntry = defineLink({
  apiName: "recordsJournalEntry",
  one: {
    object: objAccessPolicy,
    metadata: {
      apiName: "journalEntries",
      displayName: "journalEntries",
      pluralDisplayName: "journalEntries",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objPolicyJournalEntry,
    metadata: {
      apiName: "recordedPolicy",
      displayName: "recordedPolicy",
      pluralDisplayName: "recordedPolicy",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "policyCid",
});

export const linkToRepositoryAnchor = defineLink({
  apiName: "kmsAccessPolicyToRepositoryAnchor",
  one: {
    object: extRepositoryAnchor as unknown as ObjectType,
    metadata: {
      apiName: "kmsAccessPolicyGovernedRecords",
      displayName: "kmsAccessPolicyGovernedRecords",
      pluralDisplayName: "kmsAccessPolicyGovernedRecords",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objAccessPolicy,
    metadata: {
      apiName: "repositoryAnchor",
      displayName: "repositoryAnchor",
      pluralDisplayName: "repositoryAnchor",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "repositoryAnchorId",
});

export const linkToCanonicalParent = defineLink({
  apiName: "kmsAccessPolicyToCanonicalParent",
  one: {
    object: extCanonicalParent as unknown as ObjectType,
    metadata: {
      apiName: "kmsAccessPolicyDomainItems",
      displayName: "kmsAccessPolicyDomainItems",
      pluralDisplayName: "kmsAccessPolicyDomainItems",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objAccessPolicy,
    metadata: {
      apiName: "canonicalDomain",
      displayName: "canonicalDomain",
      pluralDisplayName: "canonicalDomain",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "canonicalTargetId",
});

export const actionIssueAccessPolicy = defineCreateObjectAction({
  objectType: objAccessPolicy,
  apiName: "issue-access-policy",
  displayName: "Issue Access Policy",
  description: "Issue a new ES256-signed access policy granting specified DIDs read access to a kagitaba:// resource pattern. Computes deterministic policy CID and records a journal entry.",
  status: "active",
  parameterConfiguration: {
    policyCid: reqStr(),
    resourcePattern: reqStr(),
    issuerDid: reqStr(),
    issuedAt: reqTs(),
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
  description: "Add a new DID recipient to an existing access policy, creating a new policy version with the old head marked as superseded.",
  status: "active",
  parameterConfiguration: {
    policyCid: reqStr(),
    resourcePattern: reqStr(),
    issuerDid: reqStr(),
    issuedAt: reqTs(),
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
  description: "Remove a DID recipient from an existing access policy, creating a new policy version with the old head marked as superseded.",
  status: "active",
  parameterConfiguration: {
    policyCid: reqStr(),
    resourcePattern: reqStr(),
    issuerDid: reqStr(),
    issuedAt: reqTs(),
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
  description: "Tombstone an access policy by marking it as revoked, preventing further access grants through this policy.",
  status: "active",
  parameterConfiguration: {
    policyCid: reqStr(),
    resourcePattern: reqStr(),
    issuerDid: reqStr(),
    issuedAt: reqTs(),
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
  description: "Register a new kagitaba keychain item in the KMS, associating it with a kagitaba:// resource URI for policy governance.",
  status: "active",
  parameterConfiguration: {
    itemId: reqStr(),
    resourceUri: reqStr(),
    registeredAt: reqTs(),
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
  description: "Cryptographically verify the integrity and signature of a policy journal entry against the append-only journal model.",
  status: "active",
  parameterConfiguration: {
    entryId: reqStr(),
    eventType: reqStr(),
    affectedCid: reqStr(),
    recordedAt: reqTs(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});
