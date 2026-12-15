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

export namespace SigningKey {
  export type PropertyKeys =
    | 'createdAt'
    | 'egressPermitted'
    | 'executionMode'
    | 'governanceStatus'
    | 'isPubliclyExported'
    | 'keyAlgorithm'
    | 'keyFormat'
    | 'keyId'
    | 'policyCid'
    | 'rotatedAt'
    | 'updatedAt'
    | 'validationDigest';

  export interface Links {
    readonly signingKey: $SingleLinkAccessor<AccessPolicy>;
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
     *   display name: 'IsPubliclyExported'
     */
    readonly isPubliclyExported: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'KeyAlgorithm'
     */
    readonly keyAlgorithm: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'KeyFormat'
     */
    readonly keyFormat: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'KeyId'
     */
    readonly keyId: $PropType['string'];
    /**
     *   property status: active
     *
     *   display name: 'PolicyCid'
     */
    readonly policyCid: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'RotatedAt'
     */
    readonly rotatedAt: $PropType['timestamp'] | undefined;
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

  export interface ObjectSet extends $ObjectSet<SigningKey, SigningKey.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof SigningKey.Props = keyof SigningKey.Props,
  > = $Osdk.Instance<SigningKey, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof SigningKey.Props = keyof SigningKey.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface SigningKey extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'SigningKey';
  primaryKeyApiName: 'keyId';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: SigningKey.ObjectSet;
    props: SigningKey.Props;
    linksType: SigningKey.Links;
    strictProps: SigningKey.StrictProps;
    requiredProps: 'keyId';
    apiName: 'SigningKey';
    description: 'The ECDSA P-256 private key held as a Worker secret, used to sign access policy JWTs. Public key is exported for the DID document.';
    displayName: 'Signing Key';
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
      signingKey: $ObjectMetadata.Link<AccessPolicy, false>;
    };
    pluralDisplayName: '';
    primaryKeyApiName: 'keyId';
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
       *   display name: 'IsPubliclyExported'
       */
      isPubliclyExported: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'KeyAlgorithm'
       */
      keyAlgorithm: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'KeyFormat'
       */
      keyFormat: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'KeyId'
       */
      keyId: $PropertyDef<'string', 'non-nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'PolicyCid'
       */
      policyCid: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'RotatedAt'
       */
      rotatedAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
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
    rid: 'ri.SigningKey';
    status: 'ACTIVE';
    titleProperty: 'keyId';
    type: 'object';
    visibility: undefined;
  };
}

export const SigningKey = {
  type: 'object',
  apiName: 'SigningKey',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'keyId',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.SigningKey',
  },
} satisfies SigningKey & { internalDoNotUseMetadata: { rid: string } } as SigningKey;
