<!-- Auto-generated from osdk/ontology.mts + osdk/ontology.oac.kotoba. Do not hand-edit. -->
# network-awai/app-kms — Palantir OSDK & Kotoba OaC

- **Ontology RID**: `ri.ontology.main.ontology.network-awai-app-kms-v1`
- **Display Name**: Kagita KMS Access Policy Ontology
- **Verification State**: `hypothesis`
- **Canonical Interface**: `gov.DomainGovernedArtifact` (zero local interface duplication)
- **Canonical Parent Target**: `oac.SekaiShushuDomain`
- **Cross-Ontology Links (2)**: `kmsAccessPolicyToRepositoryAnchor` -> `gov.RepositoryAnchor`, `kmsAccessPolicyToCanonicalParent` -> `oac.SekaiShushuDomain`
- **Indexed Markdown Artifacts**: 4 (`osdk/docs-manifest.oac.kotoba`)

## Local ObjectTypes (6)
- `AccessPolicy` (PK: `policyCid`) — An immutable signed access policy (ES256 JWT) authorizing specific DIDs to read a kagitaba:// resource pattern.
- `KeychainItem` (PK: `itemId`) — A kagitaba keychain item whose access is governed by one or more AccessPolicy objects.
- `PolicyVersion` (PK: `versionCid`) — A specific version in the append-only policy version chain, linked to its predecessor and successor.
- `RecipientDid` (PK: `didId`) — A decentralized identifier (DID) authorized to access a keychain item under an active access policy.
- `SigningKey` (PK: `keyId`) — The ECDSA P-256 public key used to sign access policies, published in the issuer DID document.
- `PolicyJournalEntry` (PK: `entryId`) — An append-only journal entry recording a state transition in the policy lifecycle for audit and replay purposes.
