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

export namespace RecipientDid {
  export type PropertyKeys =
    | 'createdAt'
    | 'did'
    | 'didMethod'
    | 'egressPermitted'
    | 'executionMode'
    | 'firstAuthorizedAt'
    | 'governanceStatus'
    | 'isRevoked'
    | 'policyCid'
    | 'updatedAt'
    | 'validationDigest';

  export interface Links {
    readonly authorizingPolicies: $SingleLinkAccessor<AccessPolicy>;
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
     *   display name: 'Did'
     */
    readonly did: $PropType['string'];
    /**
     *   property status: active
     *
     *   display name: 'DidMethod'
     */
    readonly didMethod: $PropType['string'] | undefined;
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
     *   display name: 'FirstAuthorizedAt'
     */
    readonly firstAuthorizedAt: $PropType['timestamp'] | undefined;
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
     *   display name: 'PolicyCid'
     */
    readonly policyCid: $PropType['string'] | undefined;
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
  }
  export type StrictProps = Props;

  export interface ObjectSet extends $ObjectSet<RecipientDid, RecipientDid.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof RecipientDid.Props = keyof RecipientDid.Props,
  > = $Osdk.Instance<RecipientDid, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof RecipientDid.Props = keyof RecipientDid.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface RecipientDid extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'RecipientDid';
  primaryKeyApiName: 'did';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: RecipientDid.ObjectSet;
    props: RecipientDid.Props;
    linksType: RecipientDid.Links;
    strictProps: RecipientDid.StrictProps;
    requiredProps: 'did';
    apiName: 'RecipientDid';
    description: 'A decentralized identifier (DID) authorized to read a kagitaba:// resource under an active AccessPolicy.';
    displayName: 'Recipient DID';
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
      authorizingPolicies: $ObjectMetadata.Link<AccessPolicy, false>;
    };
    pluralDisplayName: '';
    primaryKeyApiName: 'did';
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
       *   display name: 'Did'
       */
      did: $PropertyDef<'string', 'non-nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'DidMethod'
       */
      didMethod: $PropertyDef<'string', 'nullable', 'single'>;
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
       *   display name: 'FirstAuthorizedAt'
       */
      firstAuthorizedAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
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
       *   display name: 'PolicyCid'
       */
      policyCid: $PropertyDef<'string', 'nullable', 'single'>;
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
    };
    rid: 'ri.RecipientDid';
    status: 'ACTIVE';
    titleProperty: 'did';
    type: 'object';
    visibility: undefined;
  };
}

export const RecipientDid = {
  type: 'object',
  apiName: 'RecipientDid',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'did',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.RecipientDid',
  },
} satisfies RecipientDid & { internalDoNotUseMetadata: { rid: string } } as RecipientDid;
