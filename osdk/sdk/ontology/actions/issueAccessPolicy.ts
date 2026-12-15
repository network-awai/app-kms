import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace issueAccessPolicy {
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
    entryId: {
      displayName: 'EntryId';
      multiplicity: false;
      nullable: true;
      type: 'string';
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
    isRevoked: {
      displayName: 'IsRevoked';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    issuedAt: {
      displayName: 'IssuedAt';
      multiplicity: false;
      nullable: true;
      type: 'timestamp';
    };
    issuerDid: {
      displayName: 'IssuerDid';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    isSuperseded: {
      displayName: 'IsSuperseded';
      multiplicity: false;
      nullable: true;
      type: 'boolean';
    };
    policyCid: {
      displayName: 'PolicyCid';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    resourcePattern: {
      displayName: 'ResourcePattern';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    supersededByCid: {
      displayName: 'SupersededByCid';
      multiplicity: false;
      nullable: true;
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
    versionCid: {
      displayName: 'VersionCid';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
  };

  /**
   * Issue a new signed ES256 JWT access policy granting specified DIDs read access to a kagitaba:// resource pattern. Computes the deterministic policy CID and marks any existing head
   */
  export interface Params {
    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly entryId?: ActionParam.PrimitiveType<'string'> | null;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly isRevoked: ActionParam.PrimitiveType<'boolean'>;

    readonly issuedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly issuerDid: ActionParam.PrimitiveType<'string'>;

    readonly isSuperseded?: ActionParam.PrimitiveType<'boolean'> | null;

    readonly policyCid: ActionParam.PrimitiveType<'string'>;

    readonly resourcePattern: ActionParam.PrimitiveType<'string'>;

    readonly supersededByCid?: ActionParam.PrimitiveType<'string'> | null;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;

    readonly versionCid?: ActionParam.PrimitiveType<'string'> | null;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Issue a new signed ES256 JWT access policy granting specified DIDs read access to a kagitaba:// resource pattern. Computes the deterministic policy CID and marks any existing head
     */
    applyAction<OP extends ApplyActionOptions>(
      args: issueAccessPolicy.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<issueAccessPolicy.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Issue a new signed ES256 JWT access policy granting specified DIDs read access to a kagitaba:// resource pattern. Computes the deterministic policy CID and marks any existing head
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} [entryId]
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"boolean">} isRevoked
 * @param {ActionParam.PrimitiveType<"timestamp">} [issuedAt]
 * @param {ActionParam.PrimitiveType<"string">} issuerDid
 * @param {ActionParam.PrimitiveType<"boolean">} [isSuperseded]
 * @param {ActionParam.PrimitiveType<"string">} policyCid
 * @param {ActionParam.PrimitiveType<"string">} resourcePattern
 * @param {ActionParam.PrimitiveType<"string">} [supersededByCid]
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 * @param {ActionParam.PrimitiveType<"string">} [versionCid]
 */
export interface issueAccessPolicy extends ActionDefinition<issueAccessPolicy.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'issueAccessPolicy';
    description: 'Issue a new signed ES256 JWT access policy granting specified DIDs read access to a kagitaba:// resource pattern. Computes the deterministic policy CID and marks any existing head';
    displayName: 'Issue Access Policy';
    modifiedEntities: {
      AccessPolicy: {
        created: true;
        modified: false;
      };
    };
    parameters: issueAccessPolicy.ParamsDefinition;
    rid: 'ri.action.issue-access-policy';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'issue-access-policy';

    signatures: issueAccessPolicy.Signatures;
  };
  apiName: 'issueAccessPolicy';
  type: 'action';
  unsanitizedApiName: 'issue-access-policy';
  osdkMetadata: typeof $osdkMetadata;
}

export const issueAccessPolicy: issueAccessPolicy = {
  apiName: 'issueAccessPolicy',
  type: 'action',
  unsanitizedApiName: 'issue-access-policy',
  osdkMetadata: $osdkMetadata,
};
