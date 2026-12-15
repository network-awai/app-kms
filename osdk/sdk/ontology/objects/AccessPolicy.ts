import type { PropertyDef as $PropertyDef } from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import type { KeychainItem } from './KeychainItem.js';
import type { RecipientDid } from './RecipientDid.js';
import type { PolicyVersion } from './PolicyVersion.js';
import type { SigningKey } from './SigningKey.js';
import type { PolicyJournalEntry } from './PolicyJournalEntry.js';
import type {
  PropertyKeys as $PropertyKeys,
  ObjectTypeDefinition as $ObjectTypeDefinition,
  ObjectMetadata as $ObjectMetadata,
} from '@osdk/client';
import type {
  ObjectSet as $ObjectSet,
  Osdk as $Osdk,
  OsdkObject as $OsdkObject,
  PropertyValueWireToClient as $PropType,
  SingleLinkAccessor as $SingleLinkAccessor,
} from '@osdk/client';

export namespace AccessPolicy {
  export type PropertyKeys =
    | 'createdAt'
    | 'egressPermitted'
    | 'entryId'
    | 'executionMode'
    | 'governanceStatus'
    | 'isRevoked'
    | 'issuedAt'
    | 'issuerDid'
    | 'isSuperseded'
    | 'policyCid'
    | 'resourcePattern'
    | 'supersededByCid'
    | 'updatedAt'
    | 'validationDigest'
    | 'versionCid';

  export interface Links {
    readonly authorizedRecipients: RecipientDid.ObjectSet;
    readonly governedItems: KeychainItem.ObjectSet;
    readonly journalEntry: $SingleLinkAccessor<PolicyJournalEntry>;
    readonly signedPolicies: SigningKey.ObjectSet;
    readonly version: $SingleLinkAccessor<PolicyVersion>;
  }

  export interface Props {
    /**
     *   property status: active
     *
     *   display name: 'CreatedAt'
     */
    readonly createdAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'EgressPermitted'
     */
    readonly egressPermitted: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'EntryId'
     */
    readonly entryId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ExecutionMode'
     */
    readonly executionMode: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'GovernanceStatus'
     */
    readonly governanceStatus: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'IsRevoked'
     */
    readonly isRevoked: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'IssuedAt'
     */
    readonly issuedAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'IssuerDid'
     */
    readonly issuerDid: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'IsSuperseded'
     */
    readonly isSuperseded: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'PolicyCid'
     */
    readonly policyCid: $PropType['string'];
    /**
     *   property status: active
     *
     *   display name: 'ResourcePattern'
     */
    readonly resourcePattern: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'SupersededByCid'
     */
    readonly supersededByCid: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'UpdatedAt'
     */
    readonly updatedAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ValidationDigest'
     */
    readonly validationDigest: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'VersionCid'
     */
    readonly versionCid: $PropType['string'] | undefined;
  }
  export type StrictProps = Props;

  export interface ObjectSet extends $ObjectSet<AccessPolicy, AccessPolicy.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof AccessPolicy.Props = keyof AccessPolicy.Props,
  > = $Osdk.Instance<AccessPolicy, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof AccessPolicy.Props = keyof AccessPolicy.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface AccessPolicy extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'AccessPolicy';
  primaryKeyApiName: 'policyCid';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: AccessPolicy.ObjectSet;
    props: AccessPolicy.Props;
    linksType: AccessPolicy.Links;
    strictProps: AccessPolicy.StrictProps;
    requiredProps: 'policyCid';
    apiName: 'AccessPolicy';
    description: 'A signed ES256 JWT policy that authorizes specific DIDs to read a kagitaba:// resource pattern. Identified by its deterministic policy CID (kms-sha256-<hex>).';
    displayName: 'Access Policy';
    icon: {
      type: 'blueprint';
      color: '#2D72D2';
      name: 'cube';
    };
    implements: [];
    interfaceMap: {
      DomainGovernedArtifact: {};
    };
    inverseInterfaceMap: {
      DomainGovernedArtifact: {};
    };
    links: {
      authorizedRecipients: $ObjectMetadata.Link<RecipientDid, true>;
      governedItems: $ObjectMetadata.Link<KeychainItem, true>;
      journalEntry: $ObjectMetadata.Link<PolicyJournalEntry, false>;
      signedPolicies: $ObjectMetadata.Link<SigningKey, true>;
      version: $ObjectMetadata.Link<PolicyVersion, false>;
    };
    pluralDisplayName: '';
    primaryKeyApiName: 'policyCid';
    primaryKeyType: 'string';
    properties: {
      /**
       *   property status: active
       *
       *   display name: 'CreatedAt'
       */
      createdAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'EgressPermitted'
       */
      egressPermitted: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'EntryId'
       */
      entryId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ExecutionMode'
       */
      executionMode: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'GovernanceStatus'
       */
      governanceStatus: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'IsRevoked'
       */
      isRevoked: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'IssuedAt'
       */
      issuedAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'IssuerDid'
       */
      issuerDid: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'IsSuperseded'
       */
      isSuperseded: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'PolicyCid'
       */
      policyCid: $PropertyDef<'string', 'non-nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ResourcePattern'
       */
      resourcePattern: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'SupersededByCid'
       */
      supersededByCid: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'UpdatedAt'
       */
      updatedAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ValidationDigest'
       */
      validationDigest: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'VersionCid'
       */
      versionCid: $PropertyDef<'string', 'nullable', 'single'>;
    };
    rid: 'ri.AccessPolicy';
    status: 'ACTIVE';
    titleProperty: 'policyCid';
    type: 'object';
    visibility: undefined;
  };
}

export const AccessPolicy = {
  type: 'object',
  apiName: 'AccessPolicy',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'policyCid',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.AccessPolicy',
  },
} satisfies AccessPolicy & { internalDoNotUseMetadata: { rid: string } } as AccessPolicy;
