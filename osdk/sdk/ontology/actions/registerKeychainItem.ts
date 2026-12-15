import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace registerKeychainItem {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    createdAt: {
      displayName: 'CreatedAt';
      multiplicity: false;
      nullable: false;
      type: 'timestamp';
    };
    egressPermitted: {
      displayName: 'EgressPermitted';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    executionMode: {
      displayName: 'ExecutionMode';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    governanceStatus: {
      displayName: 'GovernanceStatus';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    isActive: {
      displayName: 'IsActive';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    itemId: {
      displayName: 'ItemId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    ownerDid: {
      displayName: 'OwnerDid';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    policyCid: {
      displayName: 'PolicyCid';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    resourceUri: {
      displayName: 'ResourceUri';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    updatedAt: {
      displayName: 'UpdatedAt';
      multiplicity: false;
      nullable: true;
      type: 'timestamp';
    };
    validationDigest: {
      displayName: 'ValidationDigest';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
  };

  /**
   * Register a new kagitaba keychain item and associate it with an initial access policy governing its resource URI.
   */
  export interface Params {
    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly isActive: ActionParam.PrimitiveType<'boolean'>;

    readonly itemId: ActionParam.PrimitiveType<'string'>;

    readonly ownerDid: ActionParam.PrimitiveType<'string'>;

    readonly policyCid?: ActionParam.PrimitiveType<'string'> | null;

    readonly resourceUri: ActionParam.PrimitiveType<'string'>;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Register a new kagitaba keychain item and associate it with an initial access policy governing its resource URI.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: registerKeychainItem.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<registerKeychainItem.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Register a new kagitaba keychain item and associate it with an initial access policy governing its resource URI.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"boolean">} isActive
 * @param {ActionParam.PrimitiveType<"string">} itemId
 * @param {ActionParam.PrimitiveType<"string">} ownerDid
 * @param {ActionParam.PrimitiveType<"string">} [policyCid]
 * @param {ActionParam.PrimitiveType<"string">} resourceUri
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface registerKeychainItem extends ActionDefinition<registerKeychainItem.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'registerKeychainItem';
    description: 'Register a new kagitaba keychain item and associate it with an initial access policy governing its resource URI.';
    displayName: 'Register Keychain Item';
    modifiedEntities: {
      KeychainItem: {
        created: true;
        modified: false;
      };
    };
    parameters: registerKeychainItem.ParamsDefinition;
    rid: 'ri.action.register-keychain-item';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'register-keychain-item';

    signatures: registerKeychainItem.Signatures;
  };
  apiName: 'registerKeychainItem';
  type: 'action';
  unsanitizedApiName: 'register-keychain-item';
  osdkMetadata: typeof $osdkMetadata;
}

export const registerKeychainItem: registerKeychainItem = {
  apiName: 'registerKeychainItem',
  type: 'action',
  unsanitizedApiName: 'register-keychain-item',
  osdkMetadata: $osdkMetadata,
};
