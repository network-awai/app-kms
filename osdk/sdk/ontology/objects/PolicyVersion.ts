import type { PropertyDef as $PropertyDef } from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import type { AccessPolicy } from './AccessPolicy.js';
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

export namespace PolicyVersion {
  export type PropertyKeys =
    | 'changeType'
    | 'createdAt'
    | 'createdByDid'
    | 'egressPermitted'
    | 'executionMode'
    | 'governanceStatus'
    | 'parentCid'
    | 'updatedAt'
    | 'validationDigest'
    | 'versionCid';

  export interface Links {
    readonly versionedPolicies: AccessPolicy.ObjectSet;
  }

  export interface Props {
    /**
     *   property status: active
     *
     *   display name: 'ChangeType'
     */
    readonly changeType: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'CreatedAt'
     */
    readonly createdAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'CreatedByDid'
     */
    readonly createdByDid: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'EgressPermitted'
     */
    readonly egressPermitted: $PropType['boolean'] | undefined;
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
     *   display name: 'ParentCid'
     */
    readonly parentCid: $PropType['string'] | undefined;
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
    readonly versionCid: $PropType['string'];
  }
  export type StrictProps = Props;

  export interface ObjectSet extends $ObjectSet<PolicyVersion, PolicyVersion.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof PolicyVersion.Props = keyof PolicyVersion.Props,
  > = $Osdk.Instance<PolicyVersion, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof PolicyVersion.Props = keyof PolicyVersion.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface PolicyVersion extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'PolicyVersion';
  primaryKeyApiName: 'versionCid';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: PolicyVersion.ObjectSet;
    props: PolicyVersion.Props;
    linksType: PolicyVersion.Links;
    strictProps: PolicyVersion.StrictProps;
    requiredProps: 'versionCid';
    apiName: 'PolicyVersion';
    description: 'A specific version in the immutable version chain of an AccessPolicy, linked via supersededBy relationships.';
    displayName: 'Policy Version';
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
      versionedPolicies: $ObjectMetadata.Link<AccessPolicy, true>;
    };
    pluralDisplayName: '';
    primaryKeyApiName: 'versionCid';
    primaryKeyType: 'string';
    properties: {
      /**
       *   property status: active
       *
       *   display name: 'ChangeType'
       */
      changeType: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'CreatedAt'
       */
      createdAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'CreatedByDid'
       */
      createdByDid: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'EgressPermitted'
       */
      egressPermitted: $PropertyDef<'boolean', 'nullable', 'single'>;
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
       *   display name: 'ParentCid'
       */
      parentCid: $PropertyDef<'string', 'nullable', 'single'>;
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
      versionCid: $PropertyDef<'string', 'non-nullable', 'single'>;
    };
    rid: 'ri.PolicyVersion';
    status: 'ACTIVE';
    titleProperty: 'versionCid';
    type: 'object';
    visibility: undefined;
  };
}

export const PolicyVersion = {
  type: 'object',
  apiName: 'PolicyVersion',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'versionCid',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.PolicyVersion',
  },
} satisfies PolicyVersion & { internalDoNotUseMetadata: { rid: string } } as PolicyVersion;
