import { describe, expect, test, vi, beforeEach, afterAll } from "vitest";
import { PassThrough } from "node:stream";
import { mkdtemp, writeFile, rm, readFile, lstat, chmod, symlink } from "node:fs/promises";
import { execFileSync, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import type { Command } from "commander";
import os from "node:os";
import path from "node:path";

type SeclaiMock = {
  opts: unknown;
  // sources
  listSources: ReturnType<typeof vi.fn>;
  createSource: ReturnType<typeof vi.fn>;
  getSource: ReturnType<typeof vi.fn>;
  updateSource: ReturnType<typeof vi.fn>;
  deleteSource: ReturnType<typeof vi.fn>;
  uploadFileToSource: ReturnType<typeof vi.fn>;
  uploadInlineTextToSource: ReturnType<typeof vi.fn>;
  listSourceExports: ReturnType<typeof vi.fn>;
  createSourceExport: ReturnType<typeof vi.fn>;
  getSourceExport: ReturnType<typeof vi.fn>;
  cancelSourceExport: ReturnType<typeof vi.fn>;
  downloadSourceExport: ReturnType<typeof vi.fn>;
  estimateSourceExport: ReturnType<typeof vi.fn>;
  deleteSourceExport: ReturnType<typeof vi.fn>;
  getSourceEmbeddingMigration: ReturnType<typeof vi.fn>;
  startSourceEmbeddingMigration: ReturnType<typeof vi.fn>;
  cancelSourceEmbeddingMigration: ReturnType<typeof vi.fn>;
  // agents
  listAgents: ReturnType<typeof vi.fn>;
  createAgent: ReturnType<typeof vi.fn>;
  getAgent: ReturnType<typeof vi.fn>;
  updateAgent: ReturnType<typeof vi.fn>;
  deleteAgent: ReturnType<typeof vi.fn>;
  runAgent: ReturnType<typeof vi.fn>;
  runStreamingAgentAndWait: ReturnType<typeof vi.fn>;
  runStreamingAgent: ReturnType<typeof vi.fn>;
  runAgentAndPoll: ReturnType<typeof vi.fn>;
  listAgentRuns: ReturnType<typeof vi.fn>;
  getAgentRun: ReturnType<typeof vi.fn>;
  deleteAgentRun: ReturnType<typeof vi.fn>;
  cancelAgentRun: ReturnType<typeof vi.fn>;
  searchAgentRuns: ReturnType<typeof vi.fn>;
  getAgentDefinition: ReturnType<typeof vi.fn>;
  exportAgent: ReturnType<typeof vi.fn>;
  previewImportAgent: ReturnType<typeof vi.fn>;
  updateAgentDefinition: ReturnType<typeof vi.fn>;
  uploadAgentInput: ReturnType<typeof vi.fn>;
  getAgentInputUploadStatus: ReturnType<typeof vi.fn>;
  getAgentAttachmentReferences: ReturnType<typeof vi.fn>;
  downloadAgentRunAttachment: ReturnType<typeof vi.fn>;
  generateAgentSteps: ReturnType<typeof vi.fn>;
  generateStepConfig: ReturnType<typeof vi.fn>;
  getAgentAiConversationHistory: ReturnType<typeof vi.fn>;
  markAgentAiSuggestion: ReturnType<typeof vi.fn>;
  listRunEvaluationResults: ReturnType<typeof vi.fn>;
  disableAgent: ReturnType<typeof vi.fn>;
  enableAgent: ReturnType<typeof vi.fn>;
  getAgentCallers: ReturnType<typeof vi.fn>;
  setEmailTriggerConfig: ReturnType<typeof vi.fn>;
  setAcceptedAttachments: ReturnType<typeof vi.fn>;
  setSlackTriggerConfig: ReturnType<typeof vi.fn>;
  getMetadataKeys: ReturnType<typeof vi.fn>;
  setMetadataKeys: ReturnType<typeof vi.fn>;
  listAgentExamples: ReturnType<typeof vi.fn>;
  listAgentVersions: ReturnType<typeof vi.fn>;
  listAgentVersionHistory: ReturnType<typeof vi.fn>;
  promoteAgentVersion: ReturnType<typeof vi.fn>;
  setAgentVersionTag: ReturnType<typeof vi.fn>;
  removeAgentVersionTag: ReturnType<typeof vi.fn>;
  listVersionTagNames: ReturnType<typeof vi.fn>;
  listEmailSourceRejections: ReturnType<typeof vi.fn>;
  // contents
  uploadFileToContent: ReturnType<typeof vi.fn>;
  getContentDetail: ReturnType<typeof vi.fn>;
  deleteContent: ReturnType<typeof vi.fn>;
  listContentEmbeddings: ReturnType<typeof vi.fn>;
  replaceContentWithInlineText: ReturnType<typeof vi.fn>;
  listContentAttachments: ReturnType<typeof vi.fn>;
  getContentAttachment: ReturnType<typeof vi.fn>;
  listContentAttachmentEmbeddings: ReturnType<typeof vi.fn>;
  downloadContentAttachment: ReturnType<typeof vi.fn>;
  // kb
  listKnowledgeBases: ReturnType<typeof vi.fn>;
  createKnowledgeBase: ReturnType<typeof vi.fn>;
  getKnowledgeBase: ReturnType<typeof vi.fn>;
  updateKnowledgeBase: ReturnType<typeof vi.fn>;
  deleteKnowledgeBase: ReturnType<typeof vi.fn>;
  getKnowledgeBaseMetadataKeyStats: ReturnType<typeof vi.fn>;
  // memory
  listMemoryBanks: ReturnType<typeof vi.fn>;
  createMemoryBank: ReturnType<typeof vi.fn>;
  getMemoryBank: ReturnType<typeof vi.fn>;
  updateMemoryBank: ReturnType<typeof vi.fn>;
  deleteMemoryBank: ReturnType<typeof vi.fn>;
  getMemoryBankStats: ReturnType<typeof vi.fn>;
  getAgentsUsingMemoryBank: ReturnType<typeof vi.fn>;
  compactMemoryBank: ReturnType<typeof vi.fn>;
  deleteMemoryBankSource: ReturnType<typeof vi.fn>;
  listMemoryBankTemplates: ReturnType<typeof vi.fn>;
  testMemoryBankCompaction: ReturnType<typeof vi.fn>;
  testCompactionPromptStandalone: ReturnType<typeof vi.fn>;
  generateMemoryBankConfig: ReturnType<typeof vi.fn>;
  getMemoryBankAiLastConversation: ReturnType<typeof vi.fn>;
  acceptMemoryBankAiSuggestion: ReturnType<typeof vi.fn>;
  // evals
  listEvaluationCriteria: ReturnType<typeof vi.fn>;
  listEvaluationCriteriaPage: ReturnType<typeof vi.fn>;
  createEvaluationCriteria: ReturnType<typeof vi.fn>;
  getEvaluationCriteria: ReturnType<typeof vi.fn>;
  updateEvaluationCriteria: ReturnType<typeof vi.fn>;
  deleteEvaluationCriteria: ReturnType<typeof vi.fn>;
  getEvaluationCriteriaSummary: ReturnType<typeof vi.fn>;
  listEvaluationResults: ReturnType<typeof vi.fn>;
  createEvaluationResult: ReturnType<typeof vi.fn>;
  listCompatibleRuns: ReturnType<typeof vi.fn>;
  testDraftEvaluation: ReturnType<typeof vi.fn>;
  listAgentEvaluationResults: ReturnType<typeof vi.fn>;
  listEvaluationRuns: ReturnType<typeof vi.fn>;
  getNonManualEvaluationSummary: ReturnType<typeof vi.fn>;
  // solutions
  listSolutions: ReturnType<typeof vi.fn>;
  createSolution: ReturnType<typeof vi.fn>;
  getSolution: ReturnType<typeof vi.fn>;
  updateSolution: ReturnType<typeof vi.fn>;
  deleteSolution: ReturnType<typeof vi.fn>;
  linkAgentsToSolution: ReturnType<typeof vi.fn>;
  unlinkAgentsFromSolution: ReturnType<typeof vi.fn>;
  linkKnowledgeBasesToSolution: ReturnType<typeof vi.fn>;
  unlinkKnowledgeBasesFromSolution: ReturnType<typeof vi.fn>;
  linkSourceConnectionsToSolution: ReturnType<typeof vi.fn>;
  unlinkSourceConnectionsFromSolution: ReturnType<typeof vi.fn>;
  listSolutionConversations: ReturnType<typeof vi.fn>;
  addSolutionConversationTurn: ReturnType<typeof vi.fn>;
  markSolutionConversationTurn: ReturnType<typeof vi.fn>;
  generateSolutionAiPlan: ReturnType<typeof vi.fn>;
  generateSolutionAiKnowledgeBase: ReturnType<typeof vi.fn>;
  generateSolutionAiSource: ReturnType<typeof vi.fn>;
  acceptSolutionAiPlan: ReturnType<typeof vi.fn>;
  declineSolutionAiPlan: ReturnType<typeof vi.fn>;
  // governance
  generateGovernanceAiPlan: ReturnType<typeof vi.fn>;
  listGovernanceAiConversations: ReturnType<typeof vi.fn>;
  acceptGovernanceAiPlan: ReturnType<typeof vi.fn>;
  declineGovernanceAiPlan: ReturnType<typeof vi.fn>;
  // alerts
  listAlerts: ReturnType<typeof vi.fn>;
  getAlert: ReturnType<typeof vi.fn>;
  changeAlertStatus: ReturnType<typeof vi.fn>;
  addAlertComment: ReturnType<typeof vi.fn>;
  subscribeToAlert: ReturnType<typeof vi.fn>;
  unsubscribeFromAlert: ReturnType<typeof vi.fn>;
  listAlertConfigs: ReturnType<typeof vi.fn>;
  createAlertConfig: ReturnType<typeof vi.fn>;
  getAlertConfig: ReturnType<typeof vi.fn>;
  updateAlertConfig: ReturnType<typeof vi.fn>;
  deleteAlertConfig: ReturnType<typeof vi.fn>;
  listOrganizationAlertPreferences: ReturnType<typeof vi.fn>;
  updateOrganizationAlertPreference: ReturnType<typeof vi.fn>;
  // models
  listModels: ReturnType<typeof vi.fn>;
  getModel: ReturnType<typeof vi.fn>;
  listModelAlerts: ReturnType<typeof vi.fn>;
  markModelAlertRead: ReturnType<typeof vi.fn>;
  markAllModelAlertsRead: ReturnType<typeof vi.fn>;
  getUnreadModelAlertCount: ReturnType<typeof vi.fn>;
  getModelRecommendations: ReturnType<typeof vi.fn>;
  getGenerationTiers: ReturnType<typeof vi.fn>;
  listExperiments: ReturnType<typeof vi.fn>;
  createExperiment: ReturnType<typeof vi.fn>;
  getExperiment: ReturnType<typeof vi.fn>;
  cancelExperiment: ReturnType<typeof vi.fn>;
  deleteExperiment: ReturnType<typeof vi.fn>;
  listEmbeddingModels: ReturnType<typeof vi.fn>;
  listRerankerModels: ReturnType<typeof vi.fn>;
  // source content status
  listSourceContents: ReturnType<typeof vi.fn>;
  getSourceContentStatus: ReturnType<typeof vi.fn>;
  // cloud drives
  listCloudDriveProviders: ReturnType<typeof vi.fn>;
  listCloudDrives: ReturnType<typeof vi.fn>;
  getCloudDrive: ReturnType<typeof vi.fn>;
  updateCloudDrive: ReturnType<typeof vi.fn>;
  disconnectCloudDrive: ReturnType<typeof vi.fn>;
  deleteCloudDrive: ReturnType<typeof vi.fn>;
  getAgentsUsingCloudDrive: ReturnType<typeof vi.fn>;
  listCloudDriveRejections: ReturnType<typeof vi.fn>;
  // search
  search: ReturnType<typeof vi.fn>;
  searchDocs: ReturnType<typeof vi.fn>;
  // account
  getMe: ReturnType<typeof vi.fn>;
  getApiVersion: ReturnType<typeof vi.fn>;
  updateApiVersion: ReturnType<typeof vi.fn>;
  // email domains
  listEmailDomains: ReturnType<typeof vi.fn>;
  addEmailDomain: ReturnType<typeof vi.fn>;
  removeEmailDomain: ReturnType<typeof vi.fn>;
  verifyEmailDomain: ReturnType<typeof vi.fn>;
  setPrimaryEmailDomain: ReturnType<typeof vi.fn>;
  useSharedEmailDomain: ReturnType<typeof vi.fn>;
  sendEmailDomainTestEmail: ReturnType<typeof vi.fn>;
  getDmarcSummary: ReturnType<typeof vi.fn>;
  // inbound email
  listBlockedEmailSenders: ReturnType<typeof vi.fn>;
  blockEmailSender: ReturnType<typeof vi.fn>;
  unblockEmailSender: ReturnType<typeof vi.fn>;
  setAutoBlockMode: ReturnType<typeof vi.fn>;
  listInboundEmailRejections: ReturnType<typeof vi.fn>;
  getInboundEmailStatus: ReturnType<typeof vi.fn>;
  cancelQueuedEmailRuns: ReturnType<typeof vi.fn>;
  resumeInboundEmail: ReturnType<typeof vi.fn>;
  listAgentEmailOptOuts: ReturnType<typeof vi.fn>;
  removeAgentEmailOptOut: ReturnType<typeof vi.fn>;
  // ai
  submitAiFeedback: ReturnType<typeof vi.fn>;
  aiAssistantKnowledgeBase: ReturnType<typeof vi.fn>;
  aiAssistantSource: ReturnType<typeof vi.fn>;
  aiAssistantSolution: ReturnType<typeof vi.fn>;
  aiAssistantMemoryBank: ReturnType<typeof vi.fn>;
  getAiAssistantMemoryBankHistory: ReturnType<typeof vi.fn>;
  acceptAiAssistantPlan: ReturnType<typeof vi.fn>;
  declineAiAssistantPlan: ReturnType<typeof vi.fn>;
  acceptAiMemoryBankSuggestion: ReturnType<typeof vi.fn>;
};

const mockSsoFns = vi.hoisted(() => {
  return {
    loadSsoProfile: undefined as unknown as ReturnType<typeof vi.fn>,
    readSsoCache: undefined as unknown as ReturnType<typeof vi.fn>,
    writeSsoCache: undefined as unknown as ReturnType<typeof vi.fn>,
    deleteSsoCache: undefined as unknown as ReturnType<typeof vi.fn>,
    isTokenValid: undefined as unknown as ReturnType<typeof vi.fn>,
  };
});

const mockState = vi.hoisted(() => {
  return {
    instances: [] as SeclaiMock[],
    lastCtorArgs: undefined as unknown,
    nextListSourcesError: undefined as unknown,
    nextDownloadAgentRunAttachment: undefined as Response | undefined,
    nextDownloadAgentRunAttachmentError: undefined as unknown,
    /** Returned once by the next download call of any of the three download methods. */
    nextDownload: undefined as Response | undefined,
    /** Yielded by the next runStreamingAgent call, in place of its default event. */
    nextEvents: undefined as unknown[] | undefined,
    /** Thrown once by the next runStreamingAgentAndWait or runAgentAndPoll call. */
    nextRunError: undefined as unknown,
    modelListResponse: { models: [] } as unknown,
    /** Lets the next clients build without an API key, as the real SDK does for SSO. */
    allowSso: false,
  };
});

vi.mock("@seclai/sdk", () => {
  class SeclaiError extends Error {
    constructor(message: string) {
      super(message);
      this.name = "SeclaiError";
    }
  }

  class SeclaiConfigurationError extends SeclaiError {
    constructor(message: string) {
      super(message);
      this.name = "SeclaiConfigurationError";
    }
  }

  class SeclaiAPIStatusError extends SeclaiError {
    public readonly statusCode: number;
    public readonly method: string;
    public readonly url: string;
    public readonly responseText: string | undefined;
    public readonly headers: Headers;

    constructor(opts: {
      message: string;
      statusCode: number;
      method: string;
      url: string;
      responseText: string | undefined;
      headers?: Headers;
    }) {
      super(opts.message);
      this.name = "SeclaiAPIStatusError";
      this.statusCode = opts.statusCode;
      this.method = opts.method;
      this.url = opts.url;
      this.responseText = opts.responseText;
      this.headers = opts.headers ?? new Headers();
    }
  }

  class SeclaiAPIValidationError extends SeclaiAPIStatusError {
    public readonly validationError: unknown;
    constructor(opts: {
      message: string;
      statusCode: number;
      method: string;
      url: string;
      responseText: string | undefined;
      validationError: unknown;
    }) {
      super(opts);
      this.name = "SeclaiAPIValidationError";
      this.validationError = opts.validationError;
    }
  }

  class SeclaiStreamingError extends SeclaiError {
    public readonly runId: string | undefined;
    public readonly run: unknown;
    constructor(message: string, runId?: string, run?: unknown) {
      super(message);
      this.name = "SeclaiStreamingError";
      this.runId = runId;
      this.run = run;
    }
  }

  const takeDownload = (fallback: () => Response): Response => {
    const res = mockState.nextDownload ?? fallback();
    mockState.nextDownload = undefined;
    return res;
  };

  const takeRunError = (): undefined => {
    const err = mockState.nextRunError;
    if (err === undefined) return undefined;
    mockState.nextRunError = undefined;
    throw err;
  };

  class Seclai {
    public readonly opts: unknown;

    constructor(opts: any = {}) {
      mockState.lastCtorArgs = opts;
      mockState.instances.push(this as unknown as SeclaiMock);

      const envKey = (globalThis as any).process?.env?.SECLAI_API_KEY;
      if (!opts.apiKey && !envKey && !mockState.allowSso) {
        throw new SeclaiConfigurationError("Missing API key");
      }

      this.opts = opts;
    }

    // sources
    listSources = vi.fn(async (_opts?: any): Promise<any> => {
      if (mockState.nextListSourcesError) {
        const err = mockState.nextListSourcesError;
        mockState.nextListSourcesError = undefined;
        throw err;
      }
      return { data: [], pagination: { page: 1, limit: 20, total: 0 } };
    });
    createSource = vi.fn(async () => ({ ok: true }));
    getSource = vi.fn(async () => ({ ok: true }));
    updateSource = vi.fn(async () => ({ ok: true }));
    deleteSource = vi.fn(async () => undefined);
    uploadFileToSource = vi.fn(async () => ({ ok: true }));
    uploadInlineTextToSource = vi.fn(async () => ({ ok: true }));
    listSourceExports = vi.fn(async () => ({ ok: true }));
    createSourceExport = vi.fn(async () => ({ ok: true }));
    getSourceExport = vi.fn(async () => ({ ok: true }));
    cancelSourceExport = vi.fn(async () => ({ ok: true }));
    downloadSourceExport = vi.fn(async () => takeDownload(() => new Response("exported")));
    estimateSourceExport = vi.fn(async () => ({ ok: true }));
    deleteSourceExport = vi.fn(async () => undefined);
    getSourceEmbeddingMigration = vi.fn(async () => ({ ok: true }));
    startSourceEmbeddingMigration = vi.fn(async () => ({ ok: true }));
    cancelSourceEmbeddingMigration = vi.fn(async () => ({ ok: true }));

    // agents
    listAgents = vi.fn(async () => ({ data: [] }));
    createAgent = vi.fn(async () => ({ ok: true }));
    getAgent = vi.fn(async () => ({ ok: true }));
    updateAgent = vi.fn(async () => ({ ok: true }));
    deleteAgent = vi.fn(async () => undefined);
    runAgent = vi.fn(async () => ({ ok: true }));
    runStreamingAgentAndWait = vi.fn(async () => takeRunError() ?? { ok: true });
    runStreamingAgent = vi.fn(async function* () {
      const events = mockState.nextEvents ?? [{ type: "status", data: "done" }];
      mockState.nextEvents = undefined;
      yield* events;
    });
    runAgentAndPoll = vi.fn(async () => takeRunError() ?? { ok: true });
    listAgentRuns = vi.fn(async () => ({ ok: true }));
    getAgentRun = vi.fn(async () => ({ ok: true }));
    deleteAgentRun = vi.fn(async () => undefined);
    cancelAgentRun = vi.fn(async () => ({ ok: true }));
    searchAgentRuns = vi.fn(async () => ({ ok: true }));
    getAgentDefinition = vi.fn(async () => ({ ok: true }));
    listAgentVersions = vi.fn(async () => ({ data: [] }));
    listAgentVersionHistory = vi.fn(async () => ({ data: [] }));
    promoteAgentVersion = vi.fn(async () => ({ data: [] }));
    setAgentVersionTag = vi.fn(async () => ({ data: [] }));
    removeAgentVersionTag = vi.fn(async () => ({ data: [] }));
    listVersionTagNames = vi.fn(async () => ({ data: [] }));
    updateAgentDefinition = vi.fn(async () => ({ ok: true }));
    exportAgent = vi.fn(async () => ({ export_version: "2", agent: {} }));
    previewImportAgent = vi.fn(async () => ({ ok: true, agent_name: "n", step_count: 0 }));
    uploadAgentInput = vi.fn(async () => ({ ok: true }));
    getAgentInputUploadStatus = vi.fn(async () => ({ ok: true }));
    getAgentAttachmentReferences = vi.fn(async () => ({ requires_uploads: false }));
    // A real Response exposes both `.body` (a web ReadableStream — exercises the
    // streaming --output path) and `.arrayBuffer()` (the stdout / fallback path).
    downloadAgentRunAttachment = vi.fn(async () => {
      if (mockState.nextDownloadAgentRunAttachmentError) {
        const err = mockState.nextDownloadAgentRunAttachmentError;
        mockState.nextDownloadAgentRunAttachmentError = undefined;
        throw err;
      }
      const res = mockState.nextDownloadAgentRunAttachment ?? takeDownload(() => new Response("file-bytes"));
      mockState.nextDownloadAgentRunAttachment = undefined;
      return res;
    });
    generateAgentSteps = vi.fn(async () => ({ ok: true }));
    generateStepConfig = vi.fn(async () => ({ ok: true }));
    getAgentAiConversationHistory = vi.fn(async () => ({ ok: true }));
    markAgentAiSuggestion = vi.fn(async () => undefined);
    listRunEvaluationResults = vi.fn(async () => ({ ok: true }));
    disableAgent = vi.fn(async () => ({ ok: true }));
    enableAgent = vi.fn(async () => ({ ok: true }));
    getAgentCallers = vi.fn(async () => []);
    setEmailTriggerConfig = vi.fn(async () => ({ ok: true }));
    setAcceptedAttachments = vi.fn(async () => ({ accepted_attachments: [] }));
    getMetadataKeys = vi.fn(async () => ({ metadata_keys: [] }));
    setMetadataKeys = vi.fn(async () => ({ metadata_keys: [] }));
    setSlackTriggerConfig = vi.fn(async () => ({ trigger_id: "trig_1", missing_scopes: [] }));
    listAgentExamples = vi.fn(async () => ({ data: [], pagination: {} }));
    listEmailSourceRejections = vi.fn(async () => ({ data: [], pagination: {} }));

    // contents
    uploadFileToContent = vi.fn(async () => ({ ok: true }));
    getContentDetail = vi.fn(async () => ({ ok: true }));
    deleteContent = vi.fn(async () => undefined);
    listContentEmbeddings = vi.fn(async () => ({ ok: true }));
    replaceContentWithInlineText = vi.fn(async () => ({ ok: true }));
    listContentAttachments = vi.fn(async () => ({ data: [], pagination: {} }));
    getContentAttachment = vi.fn(async () => ({ id: "att_1" }));
    listContentAttachmentEmbeddings = vi.fn(async () => ({ data: [], pagination: {} }));
    downloadContentAttachment = vi.fn(async () => takeDownload(() => new Response("attachment-bytes")));

    // kb
    listKnowledgeBases = vi.fn(async () => ({ data: [] }));
    createKnowledgeBase = vi.fn(async () => ({ ok: true }));
    getKnowledgeBase = vi.fn(async () => ({ ok: true }));
    updateKnowledgeBase = vi.fn(async () => ({ ok: true }));
    deleteKnowledgeBase = vi.fn(async () => undefined);
    getKnowledgeBaseMetadataKeyStats = vi.fn(async () => ({ all_time: { keys: [] } }));

    // memory
    listMemoryBanks = vi.fn(async () => ({ data: [] }));
    createMemoryBank = vi.fn(async () => ({ ok: true }));
    getMemoryBank = vi.fn(async () => ({ ok: true }));
    updateMemoryBank = vi.fn(async () => ({ ok: true }));
    deleteMemoryBank = vi.fn(async () => undefined);
    getMemoryBankStats = vi.fn(async () => ({ ok: true }));
    getAgentsUsingMemoryBank = vi.fn(async () => ({ ok: true }));
    compactMemoryBank = vi.fn(async () => undefined);
    deleteMemoryBankSource = vi.fn(async () => undefined);
    listMemoryBankTemplates = vi.fn(async () => ({ ok: true }));
    testMemoryBankCompaction = vi.fn(async () => ({ ok: true }));
    testCompactionPromptStandalone = vi.fn(async () => ({ ok: true }));
    generateMemoryBankConfig = vi.fn(async () => ({ ok: true }));
    getMemoryBankAiLastConversation = vi.fn(async () => ({ ok: true }));
    acceptMemoryBankAiSuggestion = vi.fn(async () => ({ ok: true }));

    // evals
    listEvaluationCriteria = vi.fn(async () => []);
    listEvaluationCriteriaPage = vi.fn(async () => ({ data: [], pagination: {} }));
    createEvaluationCriteria = vi.fn(async () => ({ ok: true }));
    getEvaluationCriteria = vi.fn(async () => ({ ok: true }));
    updateEvaluationCriteria = vi.fn(async () => ({ ok: true }));
    deleteEvaluationCriteria = vi.fn(async () => undefined);
    getEvaluationCriteriaSummary = vi.fn(async () => ({ ok: true }));
    listEvaluationResults = vi.fn(async () => ({ ok: true }));
    createEvaluationResult = vi.fn(async () => ({ ok: true }));
    listCompatibleRuns = vi.fn(async () => ({ ok: true }));
    testDraftEvaluation = vi.fn(async () => ({ ok: true }));
    listAgentEvaluationResults = vi.fn(async () => ({ ok: true }));
    listEvaluationRuns = vi.fn(async () => ({ ok: true }));
    getNonManualEvaluationSummary = vi.fn(async () => ({ ok: true }));

    // solutions
    listSolutions = vi.fn(async () => ({ data: [] }));
    createSolution = vi.fn(async () => ({ ok: true }));
    getSolution = vi.fn(async () => ({ ok: true }));
    updateSolution = vi.fn(async () => ({ ok: true }));
    deleteSolution = vi.fn(async () => undefined);
    linkAgentsToSolution = vi.fn(async () => ({ ok: true }));
    unlinkAgentsFromSolution = vi.fn(async () => ({ ok: true }));
    linkKnowledgeBasesToSolution = vi.fn(async () => ({ ok: true }));
    unlinkKnowledgeBasesFromSolution = vi.fn(async () => ({ ok: true }));
    linkSourceConnectionsToSolution = vi.fn(async () => ({ ok: true }));
    unlinkSourceConnectionsFromSolution = vi.fn(async () => ({ ok: true }));
    listSolutionConversations = vi.fn(async () => []);
    addSolutionConversationTurn = vi.fn(async () => ({ ok: true }));
    markSolutionConversationTurn = vi.fn(async () => undefined);
    generateSolutionAiPlan = vi.fn(async () => ({ ok: true }));
    generateSolutionAiKnowledgeBase = vi.fn(async () => ({ ok: true }));
    generateSolutionAiSource = vi.fn(async () => ({ ok: true }));
    acceptSolutionAiPlan = vi.fn(async () => ({ ok: true }));
    declineSolutionAiPlan = vi.fn(async () => undefined);

    // governance
    generateGovernanceAiPlan = vi.fn(async () => ({ ok: true }));
    listGovernanceAiConversations = vi.fn(async () => []);
    acceptGovernanceAiPlan = vi.fn(async () => ({ ok: true }));
    declineGovernanceAiPlan = vi.fn(async () => undefined);

    // alerts
    listAlerts = vi.fn(async () => ({ ok: true }));
    getAlert = vi.fn(async () => ({ ok: true }));
    changeAlertStatus = vi.fn(async () => ({ ok: true }));
    addAlertComment = vi.fn(async () => ({ ok: true }));
    subscribeToAlert = vi.fn(async () => ({ ok: true }));
    unsubscribeFromAlert = vi.fn(async () => ({ ok: true }));
    listAlertConfigs = vi.fn(async () => ({ ok: true }));
    createAlertConfig = vi.fn(async () => ({ ok: true }));
    getAlertConfig = vi.fn(async () => ({ ok: true }));
    updateAlertConfig = vi.fn(async () => ({ ok: true }));
    deleteAlertConfig = vi.fn(async () => undefined);
    listOrganizationAlertPreferences = vi.fn(async () => ({ ok: true }));
    updateOrganizationAlertPreference = vi.fn(async () => ({ ok: true }));

    // models
    listModels = vi.fn(async () => ({ ok: true }));
    getModel = vi.fn(async () => ({ ok: true }));
    listModelAlerts = vi.fn(async () => ({ ok: true }));
    markModelAlertRead = vi.fn(async () => undefined);
    markAllModelAlertsRead = vi.fn(async () => undefined);
    getUnreadModelAlertCount = vi.fn(async () => ({ ok: true }));
    getModelRecommendations = vi.fn(async () => ({ ok: true }));
    getGenerationTiers = vi.fn(async () => ({ ok: true }));
    listExperiments = vi.fn(async () => ({ ok: true }));
    createExperiment = vi.fn(async () => ({ ok: true }));
    getExperiment = vi.fn(async () => ({ ok: true }));
    cancelExperiment = vi.fn(async () => ({ ok: true }));
    deleteExperiment = vi.fn(async () => undefined);
    listEmbeddingModels = vi.fn(async () => mockState.modelListResponse);
    listRerankerModels = vi.fn(async () => mockState.modelListResponse);

    // source content status
    listSourceContents = vi.fn(async () => ({ data: [], pagination: { page: 1, limit: 20, total: 0 } }));
    getSourceContentStatus = vi.fn(async () => ({ content_status: "completed" }));

    // cloud drives
    listCloudDriveProviders = vi.fn(async () => [{ key: "dropbox" }]);
    listCloudDrives = vi.fn(async () => [{ id: "cd_1" }]);
    getCloudDrive = vi.fn(async () => ({ id: "cd_1" }));
    updateCloudDrive = vi.fn(async () => ({ id: "cd_1" }));
    disconnectCloudDrive = vi.fn(async () => ({ id: "cd_1", status: "disconnected" }));
    deleteCloudDrive = vi.fn(async () => undefined);
    getAgentsUsingCloudDrive = vi.fn(async () => []);
    listCloudDriveRejections = vi.fn(async () => []);

    // search
    search = vi.fn(async () => ({ ok: true }));
    searchDocs = vi.fn(async () => ({ ok: true }));

    // account
    getMe = vi.fn(async () => ({ ok: true }));
    getApiVersion = vi.fn(async () => ({ ok: true }));
    updateApiVersion = vi.fn(async () => ({ ok: true }));

    // email domains
    listEmailDomains = vi.fn(async () => ({ ok: true }));
    addEmailDomain = vi.fn(async () => ({ ok: true }));
    removeEmailDomain = vi.fn(async () => ({ ok: true }));
    verifyEmailDomain = vi.fn(async () => ({ ok: true }));
    setPrimaryEmailDomain = vi.fn(async () => ({ ok: true }));
    useSharedEmailDomain = vi.fn(async () => undefined);
    sendEmailDomainTestEmail = vi.fn(async () => ({ ok: true }));
    getDmarcSummary = vi.fn(async () => ({ ok: true }));

    // inbound email
    listBlockedEmailSenders = vi.fn(async () => ({ ok: true }));
    blockEmailSender = vi.fn(async () => ({ ok: true }));
    unblockEmailSender = vi.fn(async () => undefined);
    setAutoBlockMode = vi.fn(async () => ({ ok: true }));
    listInboundEmailRejections = vi.fn(async () => ({ ok: true }));
    getInboundEmailStatus = vi.fn(async () => ({ ok: true }));
    cancelQueuedEmailRuns = vi.fn(async () => ({ ok: true }));
    resumeInboundEmail = vi.fn(async () => ({ ok: true }));
    listAgentEmailOptOuts = vi.fn(async () => ({ ok: true }));
    removeAgentEmailOptOut = vi.fn(async () => undefined);

    // ai
    submitAiFeedback = vi.fn(async () => ({ ok: true }));
    aiAssistantKnowledgeBase = vi.fn(async () => ({ ok: true }));
    aiAssistantSource = vi.fn(async () => ({ ok: true }));
    aiAssistantSolution = vi.fn(async () => ({ ok: true }));
    aiAssistantMemoryBank = vi.fn(async () => ({ ok: true }));
    getAiAssistantMemoryBankHistory = vi.fn(async () => ({ ok: true }));
    acceptAiAssistantPlan = vi.fn(async () => ({ ok: true }));
    declineAiAssistantPlan = vi.fn(async () => undefined);
    acceptAiMemoryBankSuggestion = vi.fn(async () => ({ ok: true }));
  }

  return {
    Seclai,
    SeclaiError,
    SeclaiConfigurationError,
    SeclaiAPIStatusError,
    SeclaiAPIValidationError,
    SeclaiStreamingError,
    loadSsoProfile: mockSsoFns.loadSsoProfile = vi.fn(async () => ({
      ssoDomain: "auth.seclai.com",
      ssoClientId: "test-client-id",
      ssoRegion: "us-west-2",
      ssoAccountId: undefined,
    })),
    readSsoCache: mockSsoFns.readSsoCache = vi.fn(async () => null),
    writeSsoCache: mockSsoFns.writeSsoCache = vi.fn(async () => undefined),
    deleteSsoCache: mockSsoFns.deleteSsoCache = vi.fn(async () => undefined),
    isTokenValid: mockSsoFns.isTokenValid = vi.fn(() => false),
    DEFAULT_SSO_DOMAIN: "auth.seclai.com",
    DEFAULT_SSO_CLIENT_ID: "test-client-id",
    DEFAULT_SSO_REGION: "us-west-2",
    SECLAI_API_URL: "https://api.seclai.com",
    // `api-version set` checks the date against this, so the mock has to carry
    // it — mirroring the real export rather than inventing values.
    SeclaiApiVersion: {
      V2026_07_01: "2026-07-01",
      V2026_07_27: "2026-07-27",
      V2026_08_03: "2026-08-03",
      V2026_08_21: "2026-08-21",
      V2026_09_28: "2026-09-28",
      V2026_09_30: "2026-09-30",
      V2026_10_03: "2026-10-03",
      Default: "2026-07-01",
      Latest: "2026-10-03",
    },
  };
});

/** The client the first invocation in this test built; fails the test if none was. */
function firstClient(): SeclaiMock {
  const client = mockState.instances[0];
  if (client === undefined) throw new Error("the command built no client");
  return client;
}

/** The client the latest invocation built; fails the test if none was. */
function newestClient(): SeclaiMock {
  const client = mockState.instances[mockState.instances.length - 1];
  if (client === undefined) throw new Error("the command built no client");
  return client;
}

async function importCli() {
  // Import after mocks are set up
  return await import("../src/cli");
}

function makeRuntime() {
  const stdoutChunks: string[] = [];
  const stderrChunks: string[] = [];
  const stdoutBytes: Uint8Array[] = [];

  const stdin = new PassThrough();
  stdin.end();

  let exitCode: number | undefined;

  return {
    rt: {
      stdin,
      writeOut: (t: string) => {
        stdoutChunks.push(t);
      },
      writeOutBytes: (b: Uint8Array) => {
        stdoutBytes.push(b);
      },
      writeErr: (t: string) => {
        stderrChunks.push(t);
      },
      setExitCode: (c: number) => {
        exitCode = c;
      },
    },
    get stdoutBytes() {
      return Buffer.concat(stdoutBytes.map((b) => Buffer.from(b)));
    },
    get stdout() {
      return stdoutChunks.join("");
    },
    get stderr() {
      return stderrChunks.join("");
    },
    get exitCode() {
      return exitCode ?? 0;
    },
  };
}

// createClient is real code and reads this, so a developer or CI runner that
// exports it — the variable this release introduces and documents — would
// otherwise fail the "no --api-version leaves apiVersion unset" test. Captured
// once and put back afterwards, like every other env var this file touches.
const inheritedApiVersion = process.env.SECLAI_API_VERSION;

beforeEach(() => {
  mockState.instances.length = 0;
  mockState.lastCtorArgs = undefined;
  mockState.nextListSourcesError = undefined;
  mockState.nextDownloadAgentRunAttachment = undefined;
  mockState.nextDownloadAgentRunAttachmentError = undefined;
  mockState.nextDownload = undefined;
  mockState.nextEvents = undefined;
  mockState.nextRunError = undefined;
  mockState.modelListResponse = { models: [] };
  mockState.allowSso = false;
  delete process.env.SECLAI_API_VERSION;
});

afterAll(() => {
  if (inheritedApiVersion === undefined) delete process.env.SECLAI_API_VERSION;
  else process.env.SECLAI_API_VERSION = inheritedApiVersion;
});

describe("seclai CLI", () => {
  test("--version prints package version", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    const pkg = await import("../package.json");
    await runCli(["node", "seclai", "--version"], io.rt);

    expect(io.exitCode).toBe(0);
    expect(io.stdout.trim()).toBe(String((pkg as any).version));
  });

  test("help includes version in description", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--help"], io.rt);

    expect(io.exitCode).toBe(0);
    expect(io.stdout).toContain("Seclai Command Line Interface (v");
    expect(io.stdout).toContain("Usage: seclai");
  });

  test("sources list calls SDK with mapped options", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(
      [
        "node",
        "seclai",
        "--api-key",
        "k",
        "sources",
        "list",
        "--page",
        "2",
        "--limit",
        "10",
        "--sort",
        "created_at",
        "--order",
        "asc",
        "--account-id",
        "9f3c2a7d-2d4a-4c8e-9d1d-3f7a2f1c0b5e",
      ],
      io.rt
    );

    expect(io.exitCode).toBe(0);
    expect(mockState.instances).toHaveLength(1);
    const client = firstClient();
    expect(client.listSources).toHaveBeenCalledWith({
      page: 2,
      limit: 10,
      sort: "created_at",
      order: "asc",
      accountId: "9f3c2a7d-2d4a-4c8e-9d1d-3f7a2f1c0b5e",
    });
  });

  test("source list is an alias for sources list", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "source", "list"], io.rt);

    expect(io.exitCode).toBe(0);
    expect(mockState.instances).toHaveLength(1);
    const client = firstClient();
    expect(client.listSources).toHaveBeenCalled();
  });

  test("agents run parses JSON input", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(
      [
        "node",
        "seclai",
        "--api-key",
        "k",
        "agents",
        "run",
        "6b9e2a1c-4d5f-4a7b-9c0d-1e2f3a4b5c6d",
        "--json",
        '{"query":"hello"}',
      ],
      io.rt
    );

    const client = firstClient();
    expect(client.runAgent).toHaveBeenCalledWith(
      "6b9e2a1c-4d5f-4a7b-9c0d-1e2f3a4b5c6d",
      { query: "hello" }
    );
  });

  test("agents run reads JSON from file", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "seclai-cli-"));
    const jsonPath = path.join(tmpDir, "run.json");
    await writeFile(jsonPath, JSON.stringify({ input: "hi" }), "utf8");

    await runCli(
      [
        "node",
        "seclai",
        "--api-key",
        "k",
        "agents",
        "run",
        "6b9e2a1c-4d5f-4a7b-9c0d-1e2f3a4b5c6d",
        "--json-file",
        jsonPath,
      ],
      io.rt
    );

    const client = firstClient();
    expect(client.runAgent).toHaveBeenCalledWith(
      "6b9e2a1c-4d5f-4a7b-9c0d-1e2f3a4b5c6d",
      { input: "hi" }
    );
  });

  test("agents run --stream uses streaming endpoint and waits", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(
      [
        "node",
        "seclai",
        "--api-key",
        "k",
        "agents",
        "run",
        "6b9e2a1c-4d5f-4a7b-9c0d-1e2f3a4b5c6d",
        "--stream",
        "--timeout-ms",
        "1234",
        "--json",
        '{"input":"hello","metadata":{}}',
      ],
      io.rt
    );

    const client = firstClient();
    expect(client.runStreamingAgentAndWait).toHaveBeenCalledWith(
      "6b9e2a1c-4d5f-4a7b-9c0d-1e2f3a4b5c6d",
      { input: "hello", metadata: {} },
      { timeoutMs: 1234 }
    );
  });

  test("agents runs get calls SDK with run id", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "agents", "runs", "get", "run_1"], io.rt);

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.getAgentRun).toHaveBeenCalledWith("run_1", undefined);
  });

  test("agents runs get --include-step-outputs passes option", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(
      ["node", "seclai", "--api-key", "k", "agents", "runs", "get", "run_1", "--include-step-outputs"],
      io.rt
    );

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.getAgentRun).toHaveBeenCalledWith("run_1", { includeStepOutputs: true });
  });

  test("agents runs delete cancels the run and warns", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "agents", "runs", "delete", "run_1"], io.rt);

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    // The endpoint behind the old deleteAgentRun was always the cancel endpoint.
    expect(client.cancelAgentRun).toHaveBeenCalledWith("run_1");
    expect(client.deleteAgentRun).not.toHaveBeenCalled();
    expect(io.stderr).toContain("deprecated");

    // stdout keeps the 1.4.0 contract. `runs cancel` prints the run object, and
    // matching it here would break every script doing `... delete | jq -e .ok`.
    expect(JSON.parse(io.stdout)).toEqual({ ok: true });
  });

  test("agents attachment-references calls getAgentAttachmentReferences", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(
      ["node", "seclai", "--api-key", "k", "agents", "attachment-references", "agent_1"],
      io.rt
    );

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.getAgentAttachmentReferences).toHaveBeenCalledWith("agent_1");
  });

  test("agents runs download-attachment writes bytes to --output file", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "seclai-cli-"));
    const outPath = path.join(tmpDir, "att.bin");

    await runCli(
      [
        "node",
        "seclai",
        "--api-key",
        "k",
        "agents",
        "runs",
        "download-attachment",
        "run_1",
        "att_1",
        "--download-name",
        "report.pdf",
        "--output",
        outPath,
      ],
      io.rt
    );

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.downloadAgentRunAttachment).toHaveBeenCalledWith("run_1", "att_1", {
      downloadName: "report.pdf",
    });
    expect(await readFile(outPath, "utf8")).toBe("file-bytes");
    await rm(tmpDir, { recursive: true, force: true });
  });

  test("agents runs download-attachment writes raw bytes to stdout without --output", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(
      ["node", "seclai", "--api-key", "k", "agents", "runs", "download-attachment", "run_1", "att_1"],
      io.rt
    );

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.downloadAgentRunAttachment).toHaveBeenCalledWith("run_1", "att_1", {});
    expect(io.stdoutBytes.toString("utf8")).toBe("file-bytes");
  });

  test("agents runs download-attachment passes the range flags and reports status and content_range", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "seclai-cli-"));
    const outPath = path.join(tmpDir, "part.bin");
    mockState.nextDownloadAgentRunAttachment = new Response("abc", {
      status: 206,
      headers: { "content-range": "bytes 0-2/10" },
    });

    await runCli(
      [
        "node", "seclai", "--api-key", "k", "agents", "runs", "download-attachment", "run_1", "att_1",
        "--range-start", "0", "--range-end", "2", "--output", outPath,
      ],
      io.rt
    );

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.downloadAgentRunAttachment).toHaveBeenCalledWith("run_1", "att_1", { rangeStart: 0, rangeEnd: 2 });
    expect(JSON.parse(io.stdout)).toEqual({ saved: outPath, bytes: 3, status: 206, content_range: "bytes 0-2/10" });
    await rm(tmpDir, { recursive: true, force: true });
  });

  test("agents runs download-attachment passes --range-suffix alone", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(
      ["node", "seclai", "--api-key", "k", "agents", "runs", "download-attachment", "run_1", "att_1", "--range-suffix", "100"],
      io.rt
    );

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.downloadAgentRunAttachment).toHaveBeenCalledWith("run_1", "att_1", { rangeSuffix: 100 });
  });

  test("agents runs download-attachment refuses a range offset that is not a whole number", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(
      ["node", "seclai", "--api-key", "k", "agents", "runs", "download-attachment", "run_1", "att_1", "--range-start", "-1"],
      io.rt
    );

    expect(io.exitCode).not.toBe(0);
    expect(mockState.instances[0]?.downloadAgentRunAttachment ?? vi.fn()).not.toHaveBeenCalled();
  });

  test("an invalid byte range is answered with a range hint, not the API-key hint", async () => {
    const { runCli } = await importCli();
    const sdk = await import("@seclai/sdk");
    mockState.nextDownloadAgentRunAttachmentError = new (sdk as any).SeclaiConfigurationError(
      "Invalid byte range: rangeEnd requires rangeStart.",
    );

    const io = makeRuntime();
    await runCli(
      ["node", "seclai", "--api-key", "k", "agents", "runs", "download-attachment", "run_1", "att_1", "--range-end", "5"],
      io.rt
    );

    expect(io.exitCode).toBe(1);
    expect(io.stderr).toContain("Invalid byte range");
    expect(io.stderr).toContain(
      "hint: --range-end needs --range-start and must not be less than it; --range-suffix goes alone and must be at least 1; " +
        `no value may exceed ${Number.MAX_SAFE_INTEGER}.\n`,
    );
    expect(io.stderr).not.toContain("SECLAI_API_KEY");
  });

  test("an API status error prints the content-range header a 416 carries", async () => {
    const { runCli } = await importCli();
    const sdk = await import("@seclai/sdk");
    mockState.nextListSourcesError = new (sdk as any).SeclaiAPIStatusError({
      message: "Range Not Satisfiable",
      statusCode: 416,
      method: "GET",
      url: "https://example.invalid/api/v2/agent-runs/r/attachments/a",
      responseText: undefined,
      headers: new Headers({ "content-range": "bytes */4096" }),
    });

    const io = makeRuntime();
    await runCli(["node", "seclai", "--api-key", "k", "sources", "list"], io.rt);

    expect(io.exitCode).toBe(1);
    expect(io.stderr).toContain("status: 416");
    expect(io.stderr).toContain("content-range: bytes */4096");
  });

  test("sources upload reads file and passes bytes", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "seclai-cli-"));
    const filePath = path.join(tmpDir, "hello.txt");
    await writeFile(filePath, "hello", "utf8");

    await runCli(
      [
        "node",
        "seclai",
        "--api-key",
        "k",
        "sources",
        "upload",
        "2b1f0f3a-1d2c-4b5a-8e9f-0a1b2c3d4e5f",
        "--file",
        filePath,
        "--title",
        "Notes",
        "--metadata",
        '{"category":"docs","author":"Ada"}',
        "--file-name",
        "hello.txt",
        "--mime-type",
        "text/plain",
      ],
      io.rt
    );

    const client = firstClient();
    expect(client.uploadFileToSource).toHaveBeenCalled();
    const [id, opts] = client.uploadFileToSource.mock.calls[0] ?? [];
    expect(id).toBe("2b1f0f3a-1d2c-4b5a-8e9f-0a1b2c3d4e5f");
    expect(opts.title).toBe("Notes");
    expect(opts.metadata).toEqual({ category: "docs", author: "Ada" });
    expect(opts.fileName).toBe("hello.txt");
    expect(opts.mimeType).toBe("text/plain");
    expect(opts.file).toBeInstanceOf(Uint8Array);
    expect((opts.file as Uint8Array).length).toBeGreaterThan(0);
    await rm(tmpDir, { recursive: true, force: true });
  });

  test("contents upload reads file and calls uploadFileToContent", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "seclai-cli-"));
    const filePath = path.join(tmpDir, "updated.pdf");
    await writeFile(filePath, "%PDF-1.4", "utf8");

    await runCli(
      [
        "node",
        "seclai",
        "--api-key",
        "k",
        "contents",
        "upload",
        "sc_cv_123",
        "--file",
        filePath,
        "--metadata",
        '{"revision":2}',
        "--file-name",
        "updated.pdf",
        "--mime-type",
        "application/pdf",
      ],
      io.rt
    );

    const client = firstClient();
    expect(client.uploadFileToContent).toHaveBeenCalled();
    const [id, opts] = client.uploadFileToContent.mock.calls[0] ?? [];
    expect(id).toBe("sc_cv_123");
    expect(opts.metadata).toEqual({ revision: 2 });
    expect(opts.fileName).toBe("updated.pdf");
    expect(opts.mimeType).toBe("application/pdf");
    expect(opts.file).toBeInstanceOf(Uint8Array);
    expect((opts.file as Uint8Array).length).toBeGreaterThan(0);
    await rm(tmpDir, { recursive: true, force: true });
  });

  /** Write `name` into a fresh temp dir, run `fn` with its path, then remove the dir. */
  async function withTempFile(name: string, content: string, fn: (filePath: string) => Promise<void>) {
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "seclai-cli-"));
    try {
      const filePath = path.join(tmpDir, name);
      await writeFile(filePath, content, "utf8");
      await fn(filePath);
    } finally {
      await rm(tmpDir, { recursive: true, force: true });
    }
  }

  test("agents upload-input with only --file names the upload after the file", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await withTempFile("photo.jpg", "jpeg-bytes", async (filePath) => {
      await runCli(["node", "seclai", "--api-key", "k", "agents", "upload-input", "agent_1", "--file", filePath], io.rt);
    });

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    const [id, opts] = client.uploadAgentInput.mock.calls[0] ?? [];
    expect(id).toBe("agent_1");
    expect(opts.fileName).toBe("photo.jpg");
    // The type comes from the name's extension, in the SDK or on the server.
    expect(opts).not.toHaveProperty("mimeType");
    expect(opts.file).toBeInstanceOf(Uint8Array);
  });

  test("agents upload-input --file-name and --mime-type override the file's name and type", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await withTempFile("photo.jpg", "jpeg-bytes", async (filePath) => {
      await runCli(
        [
          "node", "seclai", "--api-key", "k", "agents", "upload-input", "agent_1",
          "--file", filePath, "--file-name", "custom.png", "--mime-type", "image/webp",
        ],
        io.rt
      );
    });

    const client = firstClient();
    const [, opts] = client.uploadAgentInput.mock.calls[0] ?? [];
    expect(opts.fileName).toBe("custom.png");
    expect(opts.mimeType).toBe("image/webp");
  });

  test.each([
    ["sources", "uploadFileToSource", "notes.yaml"],
    ["contents", "uploadFileToContent", "report.pdf"],
  ] as const)("%s upload with only --file names the upload after the file", async (group, method, name) => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await withTempFile(name, "x", async (filePath) => {
      await runCli(["node", "seclai", "--api-key", "k", group, "upload", "id_1", "--file", filePath], io.rt);
    });

    expect(io.exitCode).toBe(0);
    const [, opts] = firstClient()[method].mock.calls[0] ?? [];
    expect(opts.fileName).toBe(name);
    expect(opts).not.toHaveProperty("mimeType");
  });

  test("upload trims --file-name and --mime-type", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await withTempFile("photo.jpg", "x", async (filePath) => {
      await runCli(
        [
          "node", "seclai", "--api-key", "k", "agents", "upload-input", "agent_1",
          "--file", filePath, "--file-name", " shot.png ", "--mime-type", "image/png\n",
        ],
        io.rt
      );
    });

    expect(io.exitCode).toBe(0);
    const [, opts] = firstClient().uploadAgentInput.mock.calls[0] ?? [];
    expect(opts.fileName).toBe("shot.png");
    expect(opts.mimeType).toBe("image/png");
  });

  test("upload accepts a --mime-type with parameters", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await withTempFile("notes.txt", "x", async (filePath) => {
      await runCli(
        ["node", "seclai", "--api-key", "k", "sources", "upload", "id_1", "--file", filePath, "--mime-type", "text/plain; charset=utf-8"],
        io.rt
      );
    });

    expect(io.exitCode).toBe(0);
    const [, opts] = firstClient().uploadFileToSource.mock.calls[0] ?? [];
    expect(opts.mimeType).toBe("text/plain; charset=utf-8");
  });

  test.each(["image/pñg", "text/plain\t; charset=utf-8"])("upload refuses --mime-type %j", async (type) => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await withTempFile("photo.jpg", "x", async (filePath) => {
      await runCli(
        ["node", "seclai", "--api-key", "k", "contents", "upload", "id_1", "--file", filePath, "--mime-type", type],
        io.rt
      );
    });

    expect(io.exitCode).toBe(1);
    expect(io.stderr).toContain(`--mime-type ${JSON.stringify(type)} has a character a MIME type can't hold`);
    expect(mockState.instances[0]?.uploadFileToContent).not.toHaveBeenCalled();
  });

  test.each([
    [["agents", "upload-input", "agent_1"], "--file-name"],
    [["agents", "upload-input", "agent_1"], "--mime-type"],
    [["sources", "upload", "id_1"], "--file-name"],
    [["contents", "upload", "id_1"], "--mime-type"],
  ])("%j refuses a blank %s", async (cmd, flag) => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await withTempFile("photo.jpg", "x", async (filePath) => {
      await runCli(["node", "seclai", "--api-key", "k", ...cmd, "--file", filePath, flag, ""], io.rt);
    });

    expect(io.exitCode).toBe(1);
    expect(io.stderr).toContain(`option '${flag} `);
    expect(io.stderr).toContain("Expected a value, not an empty string.");
    // Refused while parsing, before a client is built.
    expect(mockState.instances).toHaveLength(0);
  });

  test("missing api key produces configuration error and exit code 1", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    const p = (globalThis as any).process;
    const prev = p?.env?.SECLAI_API_KEY;
    if (p?.env) delete p.env.SECLAI_API_KEY;

    await runCli(["node", "seclai", "sources", "list"], io.rt);

    expect(io.exitCode).toBe(1);
    expect(io.stderr).toContain("SeclaiConfigurationError");

    if (p?.env) {
      if (prev === undefined) delete p.env.SECLAI_API_KEY;
      else p.env.SECLAI_API_KEY = prev;
    }
  });

  test("API status errors are printed with status and url", async () => {
    const { runCli } = await importCli();

    const sdk = await import("@seclai/sdk");
    mockState.nextListSourcesError = new (sdk as any).SeclaiAPIStatusError({
      message: "Unauthorized",
      statusCode: 401,
      method: "GET",
      url: "https://example.invalid/api/sources/",
      responseText: "nope",
    });

    const io2 = makeRuntime();
    await runCli(["node", "seclai", "--api-key", "k", "sources", "list"], io2.rt);

    expect(io2.exitCode).toBe(1);
    expect(io2.stderr).toContain("SeclaiAPIStatusError");
    expect(io2.stderr).toContain("status: 401");
    expect(io2.stderr).toContain("url: https://example.invalid/api/sources/");
  });

  // --- New command group tests ---

  test("agents list calls listAgents", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "agents", "list", "--page", "1", "--limit", "5"], io.rt);

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.listAgents).toHaveBeenCalledWith({ page: 1, limit: 5 });
  });

  test("agents create calls createAgent with JSON body", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(
      ["node", "seclai", "--api-key", "k", "agents", "create", "--json", '{"name":"Test"}'],
      io.rt
    );

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.createAgent).toHaveBeenCalledWith({ name: "Test" });
  });

  test("agents get calls getAgent", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "agents", "get", "agent_1"], io.rt);

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.getAgent).toHaveBeenCalledWith("agent_1");
  });

  test("agents delete calls deleteAgent", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "agents", "delete", "agent_1"], io.rt);

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.deleteAgent).toHaveBeenCalledWith("agent_1");
  });

  test("agents runs cancel calls cancelAgentRun", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "agents", "runs", "cancel", "run_1"], io.rt);

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.cancelAgentRun).toHaveBeenCalledWith("run_1");
  });

  test("agents def get calls getAgentDefinition", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "agents", "def", "get", "agent_1"], io.rt);

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.getAgentDefinition).toHaveBeenCalledWith("agent_1", {});
  });

  test("agents export calls exportAgent with download=true by default", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "agents", "export", "agent_1"], io.rt);

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.exportAgent).toHaveBeenCalledWith("agent_1", true);
  });

  test("agents export --no-download passes download=false", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "agents", "export", "agent_1", "--no-download"], io.rt);

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.exportAgent).toHaveBeenCalledWith("agent_1", false);
  });

  test("agents preview-import sends body to previewImportAgent", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();
    const body = { agent_definition: { agent: { name: "n" } } };

    await runCli(
      ["node", "seclai", "--api-key", "k", "agents", "preview-import", "--json", JSON.stringify(body)],
      io.rt,
    );

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.previewImportAgent).toHaveBeenCalledWith(body);
  });

  test("agents run --events streams SSE events as NDJSON", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(
      ["node", "seclai", "--api-key", "k", "agents", "run", "a1", "--json", '{"input":"hi"}', "--events"],
      io.rt
    );

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.runStreamingAgent).toHaveBeenCalled();
    expect(io.stdout).toContain("status");
  });

  test("agents run --poll uses runAgentAndPoll", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(
      ["node", "seclai", "--api-key", "k", "agents", "run", "a1", "--json", '{"input":"hi"}', "--poll", "--poll-interval-ms", "500"],
      io.rt
    );

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.runAgentAndPoll).toHaveBeenCalledWith("a1", { input: "hi" }, { pollIntervalMs: 500 });
  });

  test("kb list calls listKnowledgeBases", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "kb", "list"], io.rt);

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.listKnowledgeBases).toHaveBeenCalledWith({});
  });

  test("kb create calls createKnowledgeBase", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(
      ["node", "seclai", "--api-key", "k", "kb", "create", "--json", '{"name":"MyKB"}'],
      io.rt
    );

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.createKnowledgeBase).toHaveBeenCalledWith({ name: "MyKB" });
  });

  test("memory list calls listMemoryBanks", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "memory", "list"], io.rt);

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.listMemoryBanks).toHaveBeenCalled();
  });

  test("memory stats calls getMemoryBankStats", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "memory", "stats", "mb_1"], io.rt);

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.getMemoryBankStats).toHaveBeenCalledWith("mb_1", {});
  });

  test("memory compact calls compactMemoryBank", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "memory", "compact", "mb_1"], io.rt);

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.compactMemoryBank).toHaveBeenCalledWith("mb_1");
  });

  test("evals criteria list calls listEvaluationCriteria", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "evals", "criteria", "list", "agent_1"], io.rt);

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.listEvaluationCriteria).toHaveBeenCalledWith("agent_1", {});
  });

  test("solutions list calls listSolutions", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "solutions", "list"], io.rt);

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.listSolutions).toHaveBeenCalled();
  });

  test("solutions link calls link methods", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(
      ["node", "seclai", "--api-key", "k", "solutions", "link", "sol_1", "--agents", '{"ids":["a1"]}'],
      io.rt
    );

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.linkAgentsToSolution).toHaveBeenCalledWith("sol_1", { ids: ["a1"] });
  });

  test("governance ai list calls listGovernanceAiConversations", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "governance", "ai", "list"], io.rt);

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.listGovernanceAiConversations).toHaveBeenCalled();
  });

  test("alerts list calls listAlerts with filters", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "alerts", "list", "--status", "open"], io.rt);

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.listAlerts).toHaveBeenCalledWith({ status: "open" });
  });

  test("alerts list rejects --severity", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    // `GET /alerts` declares no severity filter, so the flag could only ever
    // return unfiltered rows that look filtered. An unknown-option error is the
    // consistent outcome for input that cannot produce a correct result — the
    // same rule as --mode, --kind, --match-type and --limit.
    const exitCode = await runCli(
      ["node", "seclai", "--api-key", "k", "alerts", "list", "--severity", "high"],
      io.rt
    );

    expect(exitCode).not.toBe(0);
    expect(mockState.instances).toHaveLength(0);
  });

  test("alerts configs create calls createAlertConfig", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(
      ["node", "seclai", "--api-key", "k", "alerts", "configs", "create", "--json", '{"name":"My Config"}'],
      io.rt
    );

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.createAlertConfig).toHaveBeenCalledWith({ name: "My Config" });
  });

  test("models alerts list calls listModelAlerts", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "models", "alerts", "list"], io.rt);

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.listModelAlerts).toHaveBeenCalled();
  });

  test("models recommendations calls getModelRecommendations", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "models", "recommendations", "model_1"], io.rt);

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.getModelRecommendations).toHaveBeenCalledWith("model_1", {});
  });

  test("models list calls listModels", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "models", "list", "--provider", "openai"], io.rt);

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.listModels).toHaveBeenCalledWith({ provider: "openai" });
  });

  test("models get calls getModel", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "models", "get", "gpt-4o"], io.rt);

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.getModel).toHaveBeenCalledWith("gpt-4o");
  });

  test("models experiments list calls listExperiments", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "models", "experiments", "list", "--days", "7"], io.rt);

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.listExperiments).toHaveBeenCalledWith({ days: 7 });
  });

  test("models experiments create calls createExperiment", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "models", "experiments", "create", "--json", '{"model_ids":["gpt-4o"],"prompt":"Hello"}'], io.rt);

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.createExperiment).toHaveBeenCalledWith({ model_ids: ["gpt-4o"], prompt: "Hello" });
  });

  test("models experiments get calls getExperiment", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "models", "experiments", "get", "exp_1"], io.rt);

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.getExperiment).toHaveBeenCalledWith("exp_1");
  });

  test("models experiments cancel calls cancelExperiment", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "models", "experiments", "cancel", "exp_1"], io.rt);

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.cancelExperiment).toHaveBeenCalledWith("exp_1");
  });

  test("models experiments delete calls deleteExperiment", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "models", "experiments", "delete", "exp_1"], io.rt);

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.deleteExperiment).toHaveBeenCalledWith("exp_1");
  });

  test("search calls search with query", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(
      ["node", "seclai", "--api-key", "k", "search", "--query", "deployment guide", "--limit", "5"],
      io.rt
    );

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.search).toHaveBeenCalledWith({ query: "deployment guide", limit: 5 });
  });

  test("ai feedback calls submitAiFeedback", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(
      ["node", "seclai", "--api-key", "k", "ai", "feedback", "--json", '{"feedback":"great"}'],
      io.rt
    );

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.submitAiFeedback).toHaveBeenCalledWith({ feedback: "great" });
  });

  test("sources create calls createSource", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(
      ["node", "seclai", "--api-key", "k", "sources", "create", "--json", '{"name":"New Source"}'],
      io.rt
    );

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.createSource).toHaveBeenCalledWith({ name: "New Source" });
  });

  test("sources exports list calls listSourceExports", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(
      ["node", "seclai", "--api-key", "k", "sources", "exports", "list", "src_1"],
      io.rt
    );

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.listSourceExports).toHaveBeenCalledWith("src_1", {});
  });

  test("contents replace-text calls replaceContentWithInlineText", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(
      ["node", "seclai", "--api-key", "k", "contents", "replace-text", "cv_1", "--json", '{"text":"new content"}'],
      io.rt
    );

    expect(io.exitCode).toBe(0);
    const client = firstClient();
    expect(client.replaceContentWithInlineText).toHaveBeenCalledWith("cv_1", { text: "new content" });
  });

  test("skills install writes skill files", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "seclai-cli-skills-"));

    await runCli(
      ["node", "seclai", "skills", "install", "--tool", "copilot", "--dir", tmpDir],
      io.rt
    );

    expect(io.exitCode).toBe(0);
    const parsed = JSON.parse(io.stdout);
    expect(parsed.ok).toBe(true);
    expect(parsed.tools).toEqual(["copilot"]);

    // Derived, not a magic number: every file under skills/seclai-cli/ ships,
    // so adding a reference must not require editing this assertion. Resolved
    // against this file rather than the process cwd, which vitest does not
    // promise to leave at the repo root.
    const { existsSync, readdirSync } = await import("node:fs");
    const referencesDir = new URL("../skills/seclai-cli/references/", import.meta.url);
    const expectedFiles = 1 + readdirSync(referencesDir).filter((f) => f.endsWith(".md")).length;
    expect(parsed.filesWritten).toBe(expectedFiles);

    // Verify files were written
    const installed = path.join(tmpDir, ".github", "copilot", "seclai-cli");
    expect(existsSync(path.join(installed, "SKILL.md"))).toBe(true);
    expect(existsSync(path.join(installed, "references", "streaming.md"))).toBe(true);
    expect(existsSync(path.join(installed, "references", "agents.md"))).toBe(true);

    // Clean up
    await rm(tmpDir, { recursive: true });
  });

  test("mcp configure writes MCP config", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "seclai-cli-mcp-"));

    await runCli(
      ["node", "seclai", "mcp", "configure", "--key", "test-key", "--target", "claude-code", "--dir", tmpDir],
      io.rt
    );

    expect(io.exitCode).toBe(0);
    const parsed = JSON.parse(io.stdout);
    expect(parsed.ok).toBe(true);
    expect(parsed.targets).toEqual(["claude-code"]);

    // Verify config was written
    const config = JSON.parse(await readFile(path.join(tmpDir, ".mcp.json"), "utf8"));
    expect(config.mcpServers.seclai.url).toBe("https://api.seclai.com/mcp");
    expect(config.mcpServers.seclai.headers["X-API-Key"]).toBe("test-key");

    await rm(tmpDir, { recursive: true });
  });

  test("mcp configure merges into existing config", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "seclai-cli-mcp-"));
    // Write an existing config with another MCP server
    await writeFile(path.join(tmpDir, ".mcp.json"), JSON.stringify({
      mcpServers: { other: { type: "stdio", command: "echo" } }
    }), "utf8");

    await runCli(
      ["node", "seclai", "mcp", "configure", "--key", "k2", "--target", "claude-code", "--dir", tmpDir],
      io.rt
    );

    expect(io.exitCode).toBe(0);
    const config = JSON.parse(await readFile(path.join(tmpDir, ".mcp.json"), "utf8"));
    expect(config.mcpServers.other).toEqual({ type: "stdio", command: "echo" });
    expect(config.mcpServers.seclai.headers["X-API-Key"]).toBe("k2");

    await rm(tmpDir, { recursive: true });
  });

  test("mcp show outputs config snippet", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "mcp", "show"], io.rt);

    expect(io.exitCode).toBe(0);
    const parsed = JSON.parse(io.stdout);
    expect(parsed.mcpServers.seclai.type).toBe("streamable-http");
    expect(parsed.mcpServers.seclai.url).toBe("https://api.seclai.com/mcp");
    expect(parsed.mcpServers.seclai.headers["X-API-Key"]).toBe("YOUR_API_KEY");
  });

  test("missing api key hint suggests SECLAI_API_KEY", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    const p = (globalThis as any).process;
    const prev = p?.env?.SECLAI_API_KEY;
    if (p?.env) delete p.env.SECLAI_API_KEY;

    await runCli(["node", "seclai", "sources", "list"], io.rt);

    expect(io.exitCode).toBe(1);
    expect(io.stderr).toContain("hint: Set the SECLAI_API_KEY environment variable or pass --api-key.");

    if (p?.env) {
      if (prev === undefined) delete p.env.SECLAI_API_KEY;
      else p.env.SECLAI_API_KEY = prev;
    }
  });

  test("--compact outputs single-line JSON", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "k", "--compact", "agents", "list"], io.rt);

    expect(io.exitCode).toBe(0);
    // With --compact, output should be a single line (no newlines inside the JSON)
    const lines = io.stdout.trim().split("\n");
    expect(lines).toHaveLength(1);
    // Should still be valid JSON
    JSON.parse(lines[0]!);
  });

  test("--user-input creates user_input body for AI commands", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(
      ["node", "seclai", "--api-key", "k", "ai", "kb", "--user-input", "Create a support KB"],
      io.rt
    );

    expect(io.exitCode).toBe(0);
    expect(mockState.instances).toHaveLength(1);
    const client = firstClient();
    expect(client!.aiAssistantKnowledgeBase).toHaveBeenCalledWith({ user_input: "Create a support KB" });
  });

  test("completion bash outputs bash script", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "completion", "bash"], io.rt);

    expect(io.exitCode).toBe(0);
    expect(io.stdout).toContain("_seclai_completions");
    expect(io.stdout).toContain("complete -F");
    // New 1.3.0 commands are offered by the completion script.
    expect(io.stdout).toContain("attachment-references");
    expect(io.stdout).toContain("download-attachment");
    expect(io.stdout).toContain("preview-import");
    expect(io.stdout).toContain("experiments");
  });

  test("completion zsh outputs zsh script", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "completion", "zsh"], io.rt);

    expect(io.exitCode).toBe(0);
    expect(io.stdout).toContain("#compdef seclai");
    expect(io.stdout).toContain("_seclai");
  });

  test("completion fish outputs fish script", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "completion", "fish"], io.rt);

    expect(io.exitCode).toBe(0);
    expect(io.stdout).toContain("complete -c seclai");
  });

  test("completion unknown shell gives error", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "completion", "powershell"], io.rt);

    expect(io.exitCode).toBe(1);
    expect(io.stderr).toContain("Unknown shell");
  });

  // ── auth ────────────────────────────────────────────────────────────────

  test("auth status shows not_authenticated when no cached token", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    mockSsoFns.readSsoCache.mockResolvedValueOnce(null);

    await runCli(["node", "seclai", "auth", "status"], io.rt);

    expect(io.exitCode).toBe(0);
    const result = JSON.parse(io.stdout);
    expect(result.status).toBe("not_authenticated");
    expect(result.profile).toBe("default");
  });

  test("auth status shows authenticated when valid cached token", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    mockSsoFns.readSsoCache.mockResolvedValueOnce({
      accessToken: "tok",
      expiresAt: new Date(Date.now() + 3600_000).toISOString(),
      clientId: "cid",
      region: "us-west-2",
      cognitoDomain: "auth.seclai.com",
    });
    mockSsoFns.isTokenValid.mockReturnValueOnce(true);

    await runCli(["node", "seclai", "auth", "status"], io.rt);

    expect(io.exitCode).toBe(0);
    const result = JSON.parse(io.stdout);
    expect(result.status).toBe("authenticated");
    expect(result.hasRefreshToken).toBe(false);
  });

  test("auth status shows expired when token is expired", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    mockSsoFns.readSsoCache.mockResolvedValueOnce({
      accessToken: "tok",
      expiresAt: new Date(Date.now() - 1000).toISOString(),
      clientId: "cid",
      region: "us-west-2",
      cognitoDomain: "auth.seclai.com",
    });
    mockSsoFns.isTokenValid.mockReturnValueOnce(false);

    await runCli(["node", "seclai", "auth", "status"], io.rt);

    expect(io.exitCode).toBe(0);
    const result = JSON.parse(io.stdout);
    expect(result.status).toBe("expired");
  });

  test("auth logout deletes cached tokens", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "auth", "logout"], io.rt);

    expect(io.exitCode).toBe(0);
    const result = JSON.parse(io.stdout);
    expect(result.status).toBe("logged_out");
    expect(result.profile).toBe("default");
    expect(mockSsoFns.deleteSsoCache).toHaveBeenCalled();
  });

  test("auth login rejects invalid port", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "auth", "login", "--port", "abc", "--no-browser"], io.rt);

    expect(io.exitCode).toBe(1);
    expect(io.stderr).toContain("Invalid port");
  });

  test("auth login rejects out-of-range port", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "auth", "login", "--port", "99999", "--no-browser"], io.rt);

    expect(io.exitCode).toBe(1);
    expect(io.stderr).toContain("Invalid port");
  });

  // ── configure ───────────────────────────────────────────────────────────

  test("configure list outputs empty profiles when no config file", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "configure", "list", "--config-dir", "/tmp/nonexistent-seclai-dir"], io.rt);

    expect(io.exitCode).toBe(0);
    const result = JSON.parse(io.stdout);
    expect(result.profiles).toEqual([]);
    expect(result.configFile).toContain("config");
  });

  test("configure list parses profiles from config file", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "seclai-test-"));
    try {
      await writeFile(
        path.join(tmpDir, "config"),
        "[default]\nsso_domain = auth.seclai.com\n\n[profile staging]\nsso_domain = staging.seclai.com\n"
      );

      await runCli(["node", "seclai", "configure", "list", "--config-dir", tmpDir], io.rt);

      expect(io.exitCode).toBe(0);
      const result = JSON.parse(io.stdout);
      expect(result.profiles).toEqual(["default", "staging"]);
    } finally {
      await rm(tmpDir, { recursive: true });
    }
  });
});

describe("seclai CLI — profile api_url (#23)", () => {
  const ENV_KEYS = ["SECLAI_API_URL", "SECLAI_API_KEY", "SECLAI_PROFILE", "SECLAI_CONFIG_DIR"] as const;
  let saved: Record<string, string | undefined> = {};
  let tmpDir: string;

  beforeEach(async () => {
    saved = {};
    for (const k of ENV_KEYS) {
      saved[k] = process.env[k];
      delete process.env[k];
    }
    tmpDir = await mkdtemp(path.join(os.tmpdir(), "seclai-apiurl-"));
    return async () => {
      for (const k of ENV_KEYS) {
        if (saved[k] === undefined) delete process.env[k];
        else process.env[k] = saved[k];
      }
      await rm(tmpDir, { recursive: true, force: true });
    };
  });

  /** The base URL and profile a client built with SSO credentials (no API key) gets. */
  async function clientFor(config: string | undefined, args: string[]): Promise<{ baseUrl?: string; profile?: string }> {
    if (config !== undefined) await writeFile(path.join(tmpDir, "config"), config);
    mockState.allowSso = true;
    const { runCli } = await importCli();
    const io = makeRuntime();
    await runCli(["node", "seclai", "--config-dir", tmpDir, ...args, "sources", "list"], io.rt);
    expect(io.exitCode, io.stderr).toBe(0);
    return newestClient().opts as { baseUrl?: string; profile?: string };
  }

  async function baseUrlFor(config: string | undefined, args: string[]): Promise<unknown> {
    return (await clientFor(config, args)).baseUrl;
  }

  test("no config and no SECLAI_API_URL calls production", async () => {
    expect(await baseUrlFor(undefined, [])).toBe("https://api.seclai.com");
  });

  test("a profile's api_url is the base URL", async () => {
    const config = "[profile dev]\nsso_domain = auth.dev.example\napi_url = https://api.dev.example\n";
    expect(await baseUrlFor(config, ["--profile", "dev"])).toBe("https://api.dev.example");
  });

  test("SECLAI_PROFILE selects the profile whose api_url is used", async () => {
    process.env.SECLAI_PROFILE = "dev";
    const config = "[profile dev]\napi_url = https://api.dev.example\n";
    expect(await baseUrlFor(config, [])).toBe("https://api.dev.example");
  });

  test("SECLAI_API_URL overrides the profile's api_url", async () => {
    process.env.SECLAI_API_URL = "https://api.env.example";
    const config = "[profile dev]\napi_url = https://api.dev.example\n";
    expect(await baseUrlFor(config, ["--profile", "dev"])).toBe("https://api.env.example");
  });

  test("a named profile inherits api_url from [default], and its own wins", async () => {
    const config =
      "[default]\napi_url = https://api.default.example\n\n" +
      "[profile a]\nsso_domain = x\n\n" +
      "[profile b]\napi_url = https://api.b.example\n";
    expect(await baseUrlFor(config, ["--profile", "a"])).toBe("https://api.default.example");
    expect(await baseUrlFor(config, ["--profile", "b"])).toBe("https://api.b.example");
  });

  test("an API key never goes to the profile's api_url", async () => {
    await writeFile(path.join(tmpDir, "config"), "[default]\napi_url = https://api.dev.example\n");
    const { runCli } = await importCli();
    for (const run of [
      () => runCli(["node", "seclai", "--api-key", "k", "--config-dir", tmpDir, "sources", "list"], makeRuntime().rt),
      async () => {
        process.env.SECLAI_API_KEY = "env-key";
        await runCli(["node", "seclai", "--config-dir", tmpDir, "sources", "list"], makeRuntime().rt);
      },
    ]) {
      await run();
      expect((newestClient().opts as { baseUrl?: string }).baseUrl).toBe("https://api.seclai.com");
    }
  });

  test("an empty SECLAI_PROFILE reaches the SDK as the default profile", async () => {
    // The SDK reads SECLAI_PROFILE with `??`, so "" would select no section and
    // its token would not belong to [default]'s api_url.
    process.env.SECLAI_PROFILE = "";
    const config = "[default]\napi_url = https://api.dev.example\n";
    expect(await clientFor(config, [])).toMatchObject({ baseUrl: "https://api.dev.example", profile: "default" });
  });

  test("a trailing slash on api_url is dropped", async () => {
    const config = "[default]\napi_url = https://api.dev.example//\n";
    expect(await baseUrlFor(config, [])).toBe("https://api.dev.example");
  });

  test("a profile missing from the config does not inherit [default]", async () => {
    // Matches the SDK's loadSsoProfile, which falls back to built-in defaults.
    const config = "[default]\napi_url = https://api.default.example\n";
    expect(await baseUrlFor(config, ["--profile", "nope"])).toBe("https://api.seclai.com");
  });

  test("a 401 on an SSO token names the SSO domain and the API URL", async () => {
    await writeFile(path.join(tmpDir, "config"), "[profile dev]\nsso_domain = auth.dev.example\n");
    mockSsoFns.loadSsoProfile.mockResolvedValueOnce({
      ssoDomain: "auth.dev.example",
      ssoClientId: "c",
      ssoRegion: "us-west-2",
      ssoAccountId: undefined,
    });
    mockState.allowSso = true;
    const sdk = await import("@seclai/sdk");
    mockState.nextListSourcesError = new (sdk as any).SeclaiAPIStatusError({
      message: "API_NOT_AUTHENTICATED",
      statusCode: 401,
      method: "GET",
      url: "https://api.seclai.com/sources/",
      responseText: "Invalid access token",
    });

    const { runCli } = await importCli();
    const io = makeRuntime();
    await runCli(["node", "seclai", "--profile", "dev", "--config-dir", tmpDir, "sources", "list"], io.rt);

    expect(io.exitCode).toBe(1);
    expect(io.stderr).toContain("status: 401");
    expect(io.stderr).toContain('profile "dev" signs in through SSO domain auth.dev.example');
    expect(io.stderr).toContain("rejected by https://api.seclai.com (the built-in default)");
    expect(io.stderr).toContain(`seclai --config-dir ${tmpDir} configure sso --profile-name dev`);
    expect(mockSsoFns.loadSsoProfile).toHaveBeenCalledWith(tmpDir, "dev");
  });

  test("the suggested configure command quotes a --config-dir with a space", async () => {
    const spaced = path.join(tmpDir, "My Configs");
    mockState.allowSso = true;
    const sdk = await import("@seclai/sdk");
    mockState.nextListSourcesError = new (sdk as any).SeclaiAPIStatusError({
      message: "API_NOT_AUTHENTICATED",
      statusCode: 401,
      method: "GET",
      url: "https://api.seclai.com/sources/",
      responseText: "Invalid access token",
    });
    const { runCli } = await importCli();
    const io = makeRuntime();
    await runCli(["node", "seclai", "--config-dir", spaced, "--profile", "dev", "sources", "list"], io.rt);

    expect(io.exitCode).toBe(1);
    expect(io.stderr).toContain(`seclai --config-dir '${spaced}' configure sso --profile-name dev`);
  });

  test("a 401 on an SSO token sent to SECLAI_API_URL says to change SECLAI_API_URL", async () => {
    process.env.SECLAI_API_URL = "https://api.seclai.com";
    mockState.allowSso = true;
    const sdk = await import("@seclai/sdk");
    mockState.nextListSourcesError = new (sdk as any).SeclaiAPIStatusError({
      message: "API_NOT_AUTHENTICATED",
      statusCode: 401,
      method: "GET",
      url: "https://api.seclai.com/sources/",
      responseText: "Invalid access token",
    });
    const { runCli } = await importCli();
    const io = makeRuntime();
    await runCli(["node", "seclai", "--config-dir", tmpDir, "sources", "list"], io.rt);

    expect(io.exitCode).toBe(1);
    expect(io.stderr).toContain("rejected by https://api.seclai.com (from SECLAI_API_URL)");
    expect(io.stderr).toContain("change or unset SECLAI_API_URL");
    expect(io.stderr).not.toContain("configure sso");
  });

  test("a 401 on an API key gets no SSO hint", async () => {
    const sdk = await import("@seclai/sdk");
    mockState.nextListSourcesError = new (sdk as any).SeclaiAPIStatusError({
      message: "Unauthorized",
      statusCode: 401,
      method: "GET",
      url: "https://api.seclai.com/sources/",
      responseText: "nope",
    });
    const { runCli } = await importCli();
    const io = makeRuntime();
    await runCli(["node", "seclai", "--api-key", "k", "--config-dir", tmpDir, "sources", "list"], io.rt);

    expect(io.exitCode).toBe(1);
    expect(io.stderr).not.toContain("SSO domain");
  });

  async function configureSso(answers: string[], profileName = "dev"): Promise<ReturnType<typeof makeRuntime>> {
    const { runCli } = await importCli();
    const io = makeRuntime();
    const stdin = new PassThrough();
    (io.rt as { stdin: NodeJS.ReadableStream }).stdin = stdin;
    // One line per prompt, fed as each prompt appears: each prompt opens its own
    // readline, which would swallow lines written ahead of it.
    let i = 0;
    const writeErr = io.rt.writeErr;
    io.rt.writeErr = (t: string) => {
      writeErr(t);
      if (t.endsWith(": ") && i < answers.length) {
        const answer = answers[i++]!;
        setImmediate(() => stdin.write(`${answer}\n`));
      }
    };
    await runCli(["node", "seclai", "--config-dir", tmpDir, "configure", "sso", "--profile-name", profileName], io.rt);
    return io;
  }

  test("configure sso writes a non-default api_url to the profile", async () => {
    const io = await configureSso(["auth.dev.example", "", "", "", "https://api.dev.example/"]);
    expect(io.exitCode, io.stderr).toBe(0);
    const config = await readFile(path.join(tmpDir, "config"), "utf-8");
    expect(config).toContain("[profile dev]");
    expect(config).toContain("sso_domain = auth.dev.example");
    expect(config).toContain("api_url = https://api.dev.example\n");
    expect(JSON.parse(io.stdout).api_url).toBe("https://api.dev.example");
  });

  test("configure sso leaves a default api_url out of [default]", async () => {
    const io = await configureSso(["auth.dev.example", "", "", "", ""], "default");
    expect(io.exitCode, io.stderr).toBe(0);
    const config = await readFile(path.join(tmpDir, "config"), "utf-8");
    expect(config).not.toContain("api_url");
    expect(JSON.parse(io.stdout).api_url).toBe("https://api.seclai.com");
  });

  test("configure sso writes the production api_url when [default] has another one", async () => {
    await writeFile(path.join(tmpDir, "config"), "[default]\nsso_domain = auth.dev.example\napi_url = https://api.dev.example\n");
    const io = await configureSso(["", "", "", "", ""], "prod");
    expect(io.exitCode, io.stderr).toBe(0);
    const config = await readFile(path.join(tmpDir, "config"), "utf-8");
    expect(config).toContain(
      "[profile prod]\nsso_domain = auth.seclai.com\nsso_client_id = test-client-id\nsso_region = us-west-2\nsso_account_id =\napi_url = https://api.seclai.com\n",
    );
    expect(JSON.parse(io.stdout).api_url).toBe("https://api.seclai.com");
    expect(await baseUrlFor(undefined, ["--profile", "prod"])).toBe("https://api.seclai.com");
  });

  test("configure sso writes a profile's values that match [default], so it keeps them when [default] changes", async () => {
    await writeFile(path.join(tmpDir, "config"), "[default]\nsso_domain = auth.dev.example\napi_url = https://api.dev.example\n");
    expect((await configureSso(["auth.dev.example", "", "", "", "https://api.dev.example"], "devcopy")).exitCode).toBe(0);
    expect((await configureSso(["", "", "", "", ""], "default")).exitCode).toBe(0);
    expect(await baseUrlFor(undefined, ["--profile", "devcopy"])).toBe("https://api.dev.example");
    const config = await readFile(path.join(tmpDir, "config"), "utf-8");
    expect(config).toContain("[profile devcopy]\nsso_domain = auth.dev.example\n");
  });

  test("a named profile set to the built-in defaults keeps them when [default] changes later", async () => {
    expect((await configureSso(["", "", "", "", ""], "prod")).exitCode).toBe(0);
    expect((await configureSso(["auth.dev.example", "", "", "", "https://api.dev.example"], "default")).exitCode).toBe(0);
    expect(await baseUrlFor(undefined, ["--profile", "prod"])).toBe("https://api.seclai.com");
  });

  test("configure sso does not match a longer profile name that starts with the same header", async () => {
    expect((await configureSso(["auth.dev.example", "", "", "", "https://api.dev.example"], "foo] x")).exitCode).toBe(0);
    expect((await configureSso(["auth.stage.example", "", "", "", ""], "foo")).exitCode).toBe(0);
    const config = await readFile(path.join(tmpDir, "config"), "utf-8");
    expect(config).toContain("[profile foo] x]\nsso_domain = auth.dev.example\n");
    expect(config).toContain("[profile foo]\nsso_domain = auth.stage.example\n");
  });

  test("configure sso stops a named profile inheriting [default]'s sso_account_id", async () => {
    await writeFile(path.join(tmpDir, "config"), "[default]\nsso_account_id = prod-acct\n");
    const io = await configureSso(["auth.dev.example", "", "", "", "https://api.dev.example"]);
    expect(io.exitCode, io.stderr).toBe(0);
    const { readProfileKeys } = await import("../src/helpers");
    // Empty reads as unset in the SDK (`|| undefined`), instead of inheriting prod-acct.
    expect(readProfileKeys(tmpDir, "dev").sso_account_id).toBe("");
    expect(JSON.parse(io.stdout)).not.toHaveProperty("sso_account_id");
  });

  test("configure sso keeps [default] when its only key is the cached sso_account_id", async () => {
    await writeFile(path.join(tmpDir, "config"), "[default]\nsso_account_id = acct-1\n");
    const io = await configureSso(["", "", "", "", ""], "default");
    expect(io.exitCode, io.stderr).toBe(0);
    expect(await readFile(path.join(tmpDir, "config"), "utf-8")).toBe("[default]\nsso_account_id = acct-1\n");
  });

  test("configure sso rewrites [default] to the built-in defaults when it has keys", async () => {
    await writeFile(path.join(tmpDir, "config"), "[default]\napi_url = https://api.dev.example\n");
    const io = await configureSso(["", "", "", "", ""], "default");
    expect(io.exitCode, io.stderr).toBe(0);
    const config = await readFile(path.join(tmpDir, "config"), "utf-8");
    expect(config).not.toContain("api_url");
    expect(await baseUrlFor(undefined, [])).toBe("https://api.seclai.com");
  });

  test("configure sso replaces a section whose api_url holds an IPv6 address", async () => {
    await writeFile(
      path.join(tmpDir, "config"),
      "[profile dev]\napi_url = http://[::1]:8000\n\n[profile other]\nsso_domain = o.example\n",
    );
    const io = await configureSso(["auth.dev.example", "", "", "", "http://[::1]:9000"]);
    expect(io.exitCode, io.stderr).toBe(0);
    const config = await readFile(path.join(tmpDir, "config"), "utf-8");
    expect(config).toBe(
      "[profile dev]\nsso_domain = auth.dev.example\nsso_client_id = test-client-id\nsso_region = us-west-2\nsso_account_id =\napi_url = http://[::1]:9000\n[profile other]\nsso_domain = o.example\n",
    );
  });

  test.each(["ftp://api.dev.example", "not a url"])("configure sso rejects API URL %s", async (url) => {
    const io = await configureSso(["auth.dev.example", "", "", "", url]);
    expect(io.exitCode).toBe(1);
    expect(io.stderr).toContain("Invalid API URL");
    expect(existsSync(path.join(tmpDir, "config"))).toBe(false);
  });
});

describe("seclai CLI — SDK 1.5.0 surface", () => {
  /**
   * Run a command with a stubbed API key and assert it succeeded. Returns the
   * client this invocation constructed — the newest, since `mockState.instances`
   * accumulates across every call in a test.
   */
  async function ok(argv: string[]) {
    const { runCli } = await importCli();
    const io = makeRuntime();
    await runCli(["node", "seclai", "--api-key", "k", ...argv], io.rt);
    expect(io.exitCode).toBe(0);
    return { io, client: newestClient() };
  }

  // --- API version ---

  test("--api-version reaches the SDK constructor", async () => {
    await ok(["--api-version", "2026-07-27", "agents", "list"]);
    expect(mockState.lastCtorArgs).toMatchObject({ apiVersion: "2026-07-27" });
  });

  test("no --api-version leaves apiVersion unset", async () => {
    await ok(["agents", "list"]);
    // Omitted by default: upgrading the CLI must not change a response shape.
    expect(mockState.lastCtorArgs).not.toHaveProperty("apiVersion");
  });

  test("SECLAI_API_VERSION supplies the version when the flag is absent", async () => {
    process.env.SECLAI_API_VERSION = "2026-07-01";
    try {
      await ok(["agents", "list"]);
      expect(mockState.lastCtorArgs).toMatchObject({ apiVersion: "2026-07-01" });
    } finally {
      delete process.env.SECLAI_API_VERSION;
    }
  });

  test("--api-version wins over SECLAI_API_VERSION", async () => {
    process.env.SECLAI_API_VERSION = "2026-07-01";
    try {
      await ok(["--api-version", "2026-07-27", "agents", "list"]);
      expect(mockState.lastCtorArgs).toMatchObject({ apiVersion: "2026-07-27" });
    } finally {
      delete process.env.SECLAI_API_VERSION;
    }
  });

  test("an empty --api-version is ignored with a warning", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    // The SDK tests apiVersion for truthiness, so "" sends no header and skips
    // the unknown-version guard. That is a mistake worth naming, but it is what
    // the CLI has always done, so the value is dropped and the command runs.
    const exitCode = await runCli(
      ["node", "seclai", "--api-key", "k", "--api-version", "", "agents", "list"],
      io.rt
    );

    expect(exitCode).toBe(0);
    expect(mockState.lastCtorArgs).not.toHaveProperty("apiVersion");
    expect(io.stderr).toContain("--api-version");
    expect(io.stderr).toContain("rejected in a future release");
  });

  test("an empty --api-version does not fall through to SECLAI_API_VERSION", async () => {
    // Regression: the guard used to `delete` the option, which made
    // createClient adopt the environment's version — so the CLI warned that the
    // flag was ignored and then sent a header anyway.
    process.env.SECLAI_API_VERSION = "2026-07-27";
    try {
      const { runCli } = await importCli();
      const io = makeRuntime();
      await runCli(
        ["node", "seclai", "--api-key", "k", "--api-version", "", "agents", "list"],
        io.rt
      );
      expect(io.exitCode).toBe(0);
      expect(mockState.lastCtorArgs).not.toHaveProperty("apiVersion");
      expect(io.stderr).toContain("being ignored");
    } finally {
      delete process.env.SECLAI_API_VERSION;
    }
  });

  test("a whitespace-only global value is treated as empty", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    // `--profile " "` is the same shell-expansion mistake as `--profile ""`.
    const exitCode = await runCli(
      ["node", "seclai", "--api-key", "k", "--profile", "   ", "agents", "list"],
      io.rt
    );

    expect(exitCode).not.toBe(0);
    expect(io.stderr).toContain("--profile");
  });

  test("parseNumber rejects non-integer and negative pagination values", async () => {
    for (const value of ["0x10", "1e3", "-5", "1.5"]) {
      const { runCli } = await importCli();
      const io = makeRuntime();
      const exitCode = await runCli(
        ["node", "seclai", "--api-key", "k", "email", "blocked", "list", "--limit", value],
        io.rt
      );
      // `0x10` used to be accepted as 16 — a plausible-looking wrong answer.
      expect(exitCode, `--limit ${value} should fail`).not.toBe(0);
      expect(mockState.instances).toHaveLength(0);
    }
  });

  test("api-version set rejects a version this release does not know", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    // Shape-only validation let `2026-27-07` pin the whole account.
    const exitCode = await runCli(
      ["node", "seclai", "--api-key", "k", "api-version", "set", "2026-27-07"],
      io.rt
    );

    expect(exitCode).not.toBe(0);
    expect(io.stderr).toContain("--allow-unknown-api-version");
  });

  test("api-version set accepts an unknown version with the override", async () => {
    const { client } = await ok([
      "--allow-unknown-api-version",
      "api-version",
      "set",
      "2027-01-01",
    ]);
    expect(client.updateApiVersion).toHaveBeenCalledWith("2027-01-01");
  });

  test("email enums reject a typo at parse time", async () => {
    for (const argv of [
      ["email", "blocked", "auto-block-mode", "input_and_ouput"],
      ["email", "blocked", "add", "--sender-email", "a@b.com", "--match-type", "Domain"],
      ["email", "domains", "add", "--kind", "vanty", "--value", "x.example.com"],
    ]) {
      const { runCli } = await importCli();
      const io = makeRuntime();
      const exitCode = await runCli(["node", "seclai", "--api-key", "k", ...argv], io.rt);
      expect(exitCode, `${argv.join(" ")} should fail`).not.toBe(0);
      expect(mockState.instances).toHaveLength(0);
    }
  });

  test("an empty identity flag does not abort commands that build no client", async () => {
    // Regression: the guard was a program-level preAction hook, so it aborted
    // `completion`, `skills install` and `mcp show` — none of which resolve an
    // identity. It now lives in createClient, which is the only place that does.
    const { runCli } = await importCli();
    const io = makeRuntime();

    await runCli(["node", "seclai", "--api-key", "", "completion", "bash"], io.rt);

    expect(io.exitCode).toBe(0);
    expect(io.stdout).toContain("complete -F _seclai_completions seclai");
  });

  test("--paged normalises the version-gated list keys", async () => {
    const { toPagedEnvelope } = await import("../src/helpers.js");

    // `configs` and `alerts` both become `data` from api-version 2026-07-27;
    // a bare array becomes {data}. Reading `.data` works either way.
    expect(toPagedEnvelope({ configs: [1], total: 1 }, "configs")).toEqual({ data: [1], total: 1 });
    expect(toPagedEnvelope({ alerts: [2] }, "alerts")).toEqual({ data: [2] });
    expect(toPagedEnvelope([3])).toEqual({ data: [3] });
    // Already canonical, and unrecognised shapes, pass through untouched.
    expect(toPagedEnvelope({ data: [4], pagination: {} })).toEqual({ data: [4], pagination: {} });
    expect(toPagedEnvelope({ other: 5 })).toEqual({ other: 5 });
  });

  test("a whitespace-only --api-version is not sent", async () => {
    // The first fix compared against "" exactly, so `--api-version "  "` still
    // reached the SDK and put a blank Seclai-Version header on the wire.
    process.env.SECLAI_API_VERSION = "2026-07-27";
    try {
      const { runCli } = await importCli();
      const io = makeRuntime();
      await runCli(
        ["node", "seclai", "--api-key", "k", "--api-version", "   ", "agents", "list"],
        io.rt
      );
      expect(io.exitCode).toBe(0);
      expect(mockState.lastCtorArgs).not.toHaveProperty("apiVersion");
    } finally {
      delete process.env.SECLAI_API_VERSION;
    }
  });

  test("an empty SECLAI_API_VERSION is treated as unset", async () => {
    process.env.SECLAI_API_VERSION = "";
    try {
      await ok(["agents", "list"]);
      expect(mockState.lastCtorArgs).not.toHaveProperty("apiVersion");
    } finally {
      delete process.env.SECLAI_API_VERSION;
    }
  });

  test("the identity-bearing global options reject an empty value", async () => {
    // No empty value has a legitimate meaning for any of these, and each one
    // silently resolves to a different identity or org: --api-key falls through
    // to SECLAI_API_KEY then SSO, --config-dir to another account's cached
    // tokens, --account-id drops the X-Account-Id header, --profile misses its
    // config section. Failing is the only safe reading.
    for (const flag of ["--api-key", "--profile", "--account-id", "--config-dir"]) {
      const { runCli } = await importCli();
      const io = makeRuntime();

      const exitCode = await runCli(
        ["node", "seclai", "--api-key", "k", flag, "", "agents", "list"],
        io.rt
      );

      expect(exitCode, `${flag} "" should fail`).not.toBe(0);
      expect(io.stderr, `${flag} should be named in the error`).toContain(flag);
      // No request is issued — the guard runs before any client is built.
      expect(mockState.instances, `${flag} should not reach the SDK`).toHaveLength(0);
    }
  });

  test("a non-numeric --limit fails the parse instead of sending NaN", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    // `Number("abc")` is NaN and the SDK stringifies it, so this used to leave
    // as `?limit=NaN` and come back a server 422 naming nothing.
    const exitCode = await runCli(
      ["node", "seclai", "--api-key", "k", "email", "blocked", "list", "--limit", "abc"],
      io.rt
    );

    expect(exitCode).not.toBe(0);
    expect(io.stderr).toContain("--limit");
    // Rejected during parsing, so no request is even prepared.
    expect(mockState.instances).toHaveLength(0);
  });

  test("api-version set rejects a malformed date", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    // The pin is account-wide and the CLI sends no header afterwards, so
    // nothing downstream would catch the typo.
    const exitCode = await runCli(
      ["node", "seclai", "--api-key", "k", "api-version", "set", "2026-7-27"],
      io.rt
    );

    expect(exitCode).not.toBe(0);
    expect(mockState.instances).toHaveLength(0);
  });

  test("docs search rejects an unknown --mode", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    const exitCode = await runCli(
      ["node", "seclai", "--api-key", "k", "docs", "search", "--query", "x", "--mode", "fuzzy"],
      io.rt
    );

    expect(exitCode).not.toBe(0);
    expect(mockState.instances).toHaveLength(0);
  });

  test("--allow-unknown-api-version reaches the SDK constructor", async () => {
    await ok(["--api-version", "2027-01-01", "--allow-unknown-api-version", "agents", "list"]);
    expect(mockState.lastCtorArgs).toMatchObject({ allowUnknownApiVersion: true });
  });

  test("api-version get", async () => {
    const { client } = await ok(["api-version", "get"]);
    expect(client.getApiVersion).toHaveBeenCalled();
  });

  test("api-version set", async () => {
    const { client } = await ok(["api-version", "set", "2026-07-27"]);
    expect(client.updateApiVersion).toHaveBeenCalledWith("2026-07-27");
  });

  test("api-version clear passes null", async () => {
    const { client } = await ok(["api-version", "clear"]);
    expect(client.updateApiVersion).toHaveBeenCalledWith(null);
  });

  test("me calls getMe", async () => {
    const { client } = await ok(["me"]);
    expect(client.getMe).toHaveBeenCalled();
  });

  // --- Agents ---

  test("agents disable / enable / callers", async () => {
    const disabled = await ok(["agents", "disable", "agent_1"]);
    expect(disabled.client.disableAgent).toHaveBeenCalledWith("agent_1");

    const enabled = await ok(["agents", "enable", "agent_1"]);
    expect(enabled.client.enableAgent).toHaveBeenCalledWith("agent_1");

    const callers = await ok(["agents", "callers", "agent_1"]);
    expect(callers.client.getAgentCallers).toHaveBeenCalledWith("agent_1");
  });

  test("agents triggers email-config", async () => {
    const { client } = await ok([
      "agents",
      "triggers",
      "email-config",
      "agent_1",
      "trig_1",
      "--json",
      '{"alias":"support"}',
    ]);
    expect(client.setEmailTriggerConfig).toHaveBeenCalledWith("agent_1", "trig_1", {
      alias: "support",
    });
  });

  test("agents ai history sends step_type and paging", async () => {
    const { client } = await ok([
      "agents",
      "ai",
      "history",
      "agent_1",
      "--step-type",
      "llm",
      "--step-id",
      "step_1",
      "--limit",
      "10",
      "--offset",
      "20",
    ]);
    expect(client.getAgentAiConversationHistory).toHaveBeenCalledWith("agent_1", {
      stepType: "llm",
      stepId: "step_1",
      limit: 10,
      offset: 20,
    });
  });

  test("agents ai history requires --step-type", async () => {
    const { runCli } = await importCli();
    const io = makeRuntime();

    // The API marks step_type required; without it every call answered 422.
    const exitCode = await runCli(
      ["node", "seclai", "--api-key", "k", "agents", "ai", "history", "agent_1"],
      io.rt
    );

    expect(exitCode).not.toBe(0);
  });

  // --- Email domains ---

  test("email domains list", async () => {
    const { client } = await ok(["email", "domains", "list"]);
    expect(client.listEmailDomains).toHaveBeenCalled();
  });

  test("email domains add omits delegated unless passed", async () => {
    const plain = await ok(["email", "domains", "add", "--kind", "custom", "--value", "mail.example.com"]);
    expect(plain.client.addEmailDomain).toHaveBeenCalledWith({
      kind: "custom",
      value: "mail.example.com",
    });

    const delegated = await ok([
      "email",
      "domains",
      "add",
      "--kind",
      "vanity",
      "--value",
      "acme",
      "--delegated",
    ]);
    expect(delegated.client.addEmailDomain).toHaveBeenCalledWith({
      kind: "vanity",
      value: "acme",
      delegated: true,
    });
  });

  test("email domains lifecycle commands", async () => {
    const removed = await ok(["email", "domains", "remove", "dom_1"]);
    expect(removed.client.removeEmailDomain).toHaveBeenCalledWith("dom_1");

    const verified = await ok(["email", "domains", "verify", "dom_1"]);
    expect(verified.client.verifyEmailDomain).toHaveBeenCalledWith("dom_1");

    const primary = await ok(["email", "domains", "set-primary", "dom_1"]);
    expect(primary.client.setPrimaryEmailDomain).toHaveBeenCalledWith("dom_1");

    const shared = await ok(["email", "domains", "use-shared"]);
    expect(shared.client.useSharedEmailDomain).toHaveBeenCalled();

    // Not `test` — that would shadow vitest's import for this whole body.
    const tested = await ok(["email", "domains", "test-email", "dom_1"]);
    expect(tested.client.sendEmailDomainTestEmail).toHaveBeenCalledWith("dom_1");
  });

  test("email domains dmarc passes days and top-sources", async () => {
    const { client } = await ok([
      "email",
      "domains",
      "dmarc",
      "dom_1",
      "--days",
      "7",
      "--top-sources",
      "5",
    ]);
    expect(client.getDmarcSummary).toHaveBeenCalledWith("dom_1", { days: 7, topSources: 5 });
  });

  // --- Blocked senders ---

  test("email blocked list", async () => {
    const { client } = await ok(["email", "blocked", "list", "--limit", "10", "--offset", "5"]);
    expect(client.listBlockedEmailSenders).toHaveBeenCalledWith({ limit: 10, offset: 5 });
  });

  test("email blocked add defaults match_type to address", async () => {
    const { client } = await ok(["email", "blocked", "add", "--sender-email", "spam@example.com"]);
    expect(client.blockEmailSender).toHaveBeenCalledWith({
      sender_email: "spam@example.com",
      match_type: "address",
    });
  });

  test("email blocked add accepts match-type and note", async () => {
    const { client } = await ok([
      "email",
      "blocked",
      "add",
      "--sender-email",
      "example.com",
      "--match-type",
      "domain",
      "--note",
      "phishing",
    ]);
    expect(client.blockEmailSender).toHaveBeenCalledWith({
      sender_email: "example.com",
      match_type: "domain",
      note: "phishing",
    });
  });

  test("email blocked remove and auto-block-mode", async () => {
    const removed = await ok(["email", "blocked", "remove", "blk_1"]);
    expect(removed.client.unblockEmailSender).toHaveBeenCalledWith("blk_1");

    // One of the three modes the API accepts: disabled, input, input_and_output.
    const mode = await ok(["email", "blocked", "auto-block-mode", "input_and_output"]);
    expect(mode.client.setAutoBlockMode).toHaveBeenCalledWith({ mode: "input_and_output" });
  });

  // --- Inbound health ---

  test("email inbound commands", async () => {
    const status = await ok(["email", "inbound", "status"]);
    expect(status.client.getInboundEmailStatus).toHaveBeenCalled();

    const rejections = await ok([
      "email",
      "inbound",
      "rejections",
      "--agent-id",
      "agent_1",
      "--limit",
      "10",
    ]);
    expect(rejections.client.listInboundEmailRejections).toHaveBeenCalledWith({
      agentId: "agent_1",
      limit: 10,
    });

    const cancelled = await ok(["email", "inbound", "cancel-queued"]);
    expect(cancelled.client.cancelQueuedEmailRuns).toHaveBeenCalled();

    const resumed = await ok(["email", "inbound", "resume"]);
    expect(resumed.client.resumeInboundEmail).toHaveBeenCalled();
  });

  // --- Opt-outs ---

  test("email optouts list and remove", async () => {
    const listed = await ok(["email", "optouts", "list", "--agent-id", "agent_1", "--limit", "10"]);
    expect(listed.client.listAgentEmailOptOuts).toHaveBeenCalledWith({
      agentId: "agent_1",
      limit: 10,
    });

    const removed = await ok(["email", "optouts", "remove", "opt_1"]);
    expect(removed.client.removeAgentEmailOptOut).toHaveBeenCalledWith("opt_1");
  });

  // --- Models / docs / evals ---

  test("models tiers", async () => {
    const { client } = await ok(["models", "tiers"]);
    expect(client.getGenerationTiers).toHaveBeenCalled();
  });

  test("models list passes the media capability filters", async () => {
    const { client } = await ok([
      "models",
      "list",
      "--supports-input-media",
      "image",
      "--supports-output-media",
      "video",
    ]);
    expect(client.listModels).toHaveBeenCalledWith({
      supportsInputMedia: "image",
      supportsOutputMedia: "video",
    });
  });

  test("docs search", async () => {
    const { client } = await ok([
      "docs",
      "search",
      "--query",
      "memory banks",
      "--mode",
      "semantic",
      "--limit",
      "5",
    ]);
    expect(client.searchDocs).toHaveBeenCalledWith({
      query: "memory banks",
      mode: "semantic",
      limit: 5,
    });
  });

  test("evals criteria list --paged uses the envelope method", async () => {
    const paged = await ok(["evals", "criteria", "list", "agent_1", "--paged", "--limit", "10"]);
    expect(paged.client.listEvaluationCriteriaPage).toHaveBeenCalledWith("agent_1", { limit: 10 });
    expect(paged.client.listEvaluationCriteria).not.toHaveBeenCalled();

    const bare = await ok(["evals", "criteria", "list", "agent_1", "--limit", "10"]);
    expect(bare.client.listEvaluationCriteria).toHaveBeenCalledWith("agent_1", { limit: 10 });
    expect(bare.client.listEvaluationCriteriaPage).not.toHaveBeenCalled();
  });
});

describe("seclai CLI — SDK 1.6.0 surface", () => {
  async function invoke(argv: string[]) {
    const { runCli } = await importCli();
    const io = makeRuntime();
    const before = mockState.instances.length;
    await runCli(["node", "seclai", "--api-key", "k", ...argv], io.rt);
    // Undefined when the command failed before building a client.
    const client = mockState.instances.slice(before).pop();
    return { io, client };
  }

  async function ok(argv: string[]) {
    const { io, client } = await invoke(argv);
    expect(io.stderr).toBe("");
    expect(io.exitCode).toBe(0);
    return { io, client: client as SeclaiMock };
  }

  // --- Cloud drives ---

  test("cloud-drives providers and list print the SDK's array", async () => {
    const providers = await ok(["cloud-drives", "providers"]);
    expect(providers.client.listCloudDriveProviders).toHaveBeenCalledWith();
    expect(JSON.parse(providers.io.stdout)).toEqual([{ key: "dropbox" }]);

    const listed = await ok(["cloud-drives", "list"]);
    expect(listed.client.listCloudDrives).toHaveBeenCalledWith();
    expect(JSON.parse(listed.io.stdout)).toEqual([{ id: "cd_1" }]);
  });

  test("cloud-drives get, disconnect and agents pass the connection id", async () => {
    const got = await ok(["cloud-drives", "get", "cd_1"]);
    expect(got.client.getCloudDrive).toHaveBeenCalledWith("cd_1");

    const disconnected = await ok(["cloud-drives", "disconnect", "cd_1"]);
    expect(disconnected.client.disconnectCloudDrive).toHaveBeenCalledWith("cd_1");
    expect(JSON.parse(disconnected.io.stdout)).toEqual({ id: "cd_1", status: "disconnected" });

    const agents = await ok(["cloud-drives", "agents", "cd_1"]);
    expect(agents.client.getAgentsUsingCloudDrive).toHaveBeenCalledWith("cd_1");
  });

  test("cloud-drives delete prints ok for the SDK's void", async () => {
    const { client, io } = await ok(["cloud-drives", "delete", "cd_1"]);
    expect(client.deleteCloudDrive).toHaveBeenCalledWith("cd_1");
    expect(JSON.parse(io.stdout)).toEqual({ ok: true });
  });

  test("cloud-drives rejections omits limit unless passed", async () => {
    const bare = await ok(["cloud-drives", "rejections", "cd_1"]);
    expect(bare.client.listCloudDriveRejections).toHaveBeenCalledWith("cd_1", {});

    const limited = await ok(["cloud-drives", "rejections", "cd_1", "--limit", "200"]);
    expect(limited.client.listCloudDriveRejections).toHaveBeenCalledWith("cd_1", { limit: 200 });
  });

  test("cloud-drives update sends only the fields passed", async () => {
    const renamed = await ok(["cloud-drives", "update", "cd_1", "--name", "Contracts"]);
    expect(renamed.client.updateCloudDrive).toHaveBeenCalledWith("cd_1", { name: "Contracts" });

    const moved = await ok(["cloud-drives", "update", "cd_1", "--folder-path", "/Inbox"]);
    expect(moved.client.updateCloudDrive).toHaveBeenCalledWith("cd_1", { folder_path: "/Inbox" });

    const both = await ok([
      "cloud-drives",
      "update",
      "cd_1",
      "--name",
      "Contracts",
      "--folder-path",
      "/Shared drives/Legal/Inbox",
    ]);
    expect(both.client.updateCloudDrive).toHaveBeenCalledWith("cd_1", {
      name: "Contracts",
      folder_path: "/Shared drives/Legal/Inbox",
    });
  });

  test("cloud-drives update --whole-drive sends an empty folder_path", async () => {
    const { client } = await ok(["cloud-drives", "update", "cd_1", "--whole-drive"]);
    expect(client.updateCloudDrive).toHaveBeenCalledWith("cd_1", { folder_path: "" });
  });

  test.each([
    [["cloud-drives", "update", "cd_1"], "Nothing to update"],
    [["cloud-drives", "update", "cd_1", "--folder-path", ""], "--whole-drive"],
    [["cloud-drives", "update", "cd_1", "--folder-path", "  "], "--whole-drive"],
    [["cloud-drives", "update", "cd_1", "--name", ""], "--name was given an empty value"],
    [
      ["cloud-drives", "update", "cd_1", "--folder-path", "/Inbox", "--whole-drive"],
      "only one of",
    ],
  ])("cloud-drives update refuses %j", async (argv, message) => {
    const { io, client } = await invoke(argv);
    expect(io.exitCode).toBe(1);
    expect(io.stderr).toContain(message);
    expect(client).toBeUndefined();
  });

  // --- Source content status ---

  test("sources contents list omits every option not passed", async () => {
    const { client, io } = await ok(["sources", "contents", "list", "src_1"]);
    expect(client.listSourceContents).toHaveBeenCalledWith("src_1", {});
    expect(JSON.parse(io.stdout)).toEqual({
      data: [],
      pagination: { page: 1, limit: 20, total: 0 },
    });
  });

  test("sources contents list maps its options", async () => {
    const { client } = await ok([
      "sources",
      "contents",
      "list",
      "src_1",
      "--page",
      "2",
      "--limit",
      "50",
      "--sort",
      "title",
      "--order",
      "asc",
      "--status",
      "failed",
      "--content-version-id",
      "cv_1",
      "--content-version-id",
      " cv_2 ",
    ]);
    expect(client.listSourceContents).toHaveBeenCalledWith("src_1", {
      page: 2,
      limit: 50,
      sort: "title",
      order: "asc",
      status: "failed",
      contentVersionIds: ["cv_1", "cv_2"],
    });
  });

  test.each([
    [["--content-version-id", ""]],
    [["--content-version-id", "   "]],
    [["--content-version-id", "cv_1", "--content-version-id", ""]],
  ])("sources contents list refuses a blank id: %j", async (flags) => {
    const { io, client } = await invoke(["sources", "contents", "list", "src_1", ...flags]);
    expect(io.exitCode).not.toBe(0);
    expect(io.stderr).toContain("--content-version-id");
    expect(client).toBeUndefined();
  });

  test("sources contents status", async () => {
    const { client, io } = await ok(["sources", "contents", "status", "src_1", "cv_1"]);
    expect(client.getSourceContentStatus).toHaveBeenCalledWith("src_1", "cv_1");
    expect(JSON.parse(io.stdout)).toEqual({ content_status: "completed" });
  });

  // --- Embedders and rerankers ---

  test("models embedders omits the filter unless passed", async () => {
    const bare = await ok(["models", "embedders"]);
    expect(bare.client.listEmbeddingModels).toHaveBeenCalledWith({});

    const filtered = await ok(["models", "embedders", "--supports-input-media", "image"]);
    expect(filtered.client.listEmbeddingModels).toHaveBeenCalledWith({
      supportsInputMedia: "image",
    });
  });

  test("models rerankers takes no arguments", async () => {
    const { client } = await ok(["models", "rerankers"]);
    expect(client.listRerankerModels).toHaveBeenCalledWith();
  });

  // What the SDK returns on the default version, and once the caller has opted
  // into 2026-07-27: data and pagination arrive beside the models it fills.
  const legacy = { models: [{ id: "m1" }], default_model_type: "m1" };
  const pagination = { page: 1, limit: 1, total: 1 };
  const versioned = { data: legacy.models, pagination, default_model_type: "m1", models: legacy.models };

  test.each([["embedders"], ["rerankers"]])(
    "models %s prints the same shape on either API version",
    async (command) => {
      mockState.modelListResponse = legacy;
      const before = await ok(["models", command]);
      mockState.modelListResponse = versioned;
      const after = await ok(["models", command]);

      expect(JSON.parse(before.io.stdout)).toEqual(legacy);
      expect(JSON.parse(after.io.stdout)).toEqual(legacy);
    },
  );

  test.each([["embedders"], ["rerankers"]])(
    "models %s --paged reads from data on either API version",
    async (command) => {
      mockState.modelListResponse = legacy;
      const before = await ok(["models", command, "--paged"]);
      mockState.modelListResponse = versioned;
      const after = await ok(["models", command, "--paged"]);

      expect(JSON.parse(before.io.stdout)).toEqual({
        data: [{ id: "m1" }],
        default_model_type: "m1",
      });
      expect(JSON.parse(after.io.stdout)).toEqual({
        data: [{ id: "m1" }],
        pagination,
        default_model_type: "m1",
      });
    },
  );
});

describe("seclai CLI — SDK 1.7.0 surface", () => {
  async function invoke(argv: string[]) {
    const { runCli } = await importCli();
    const io = makeRuntime();
    const before = mockState.instances.length;
    await runCli(["node", "seclai", "--api-key", "k", ...argv], io.rt);
    const client = mockState.instances.slice(before).pop();
    return { io, client };
  }

  async function ok(argv: string[]) {
    const { io, client } = await invoke(argv);
    expect(io.stderr).toBe("");
    expect(io.exitCode).toBe(0);
    return { io, client: client as SeclaiMock };
  }

  // --- Content attachments ---

  test("contents attachments list passes paging only when given", async () => {
    const bare = await ok(["contents", "attachments", "list", "cv_1"]);
    expect(bare.client.listContentAttachments).toHaveBeenCalledWith("cv_1", {});

    const paged = await ok(["contents", "attachments", "list", "cv_1", "--page", "2", "--limit", "5"]);
    expect(paged.client.listContentAttachments).toHaveBeenCalledWith("cv_1", { page: 2, limit: 5 });
  });

  test("contents attachments get sends start and end as given, including end 0", async () => {
    const bare = await ok(["contents", "attachments", "get", "cv_1", "att_1"]);
    expect(bare.client.getContentAttachment).toHaveBeenCalledWith("cv_1", "att_1", {});

    const ranged = await ok(["contents", "attachments", "get", "cv_1", "att_1", "--start", "0", "--end", "0"]);
    expect(ranged.client.getContentAttachment).toHaveBeenCalledWith("cv_1", "att_1", { start: 0, end: 0 });
  });

  test("contents attachments embeddings", async () => {
    const { client } = await ok(["contents", "attachments", "embeddings", "cv_1", "att_1", "--limit", "10"]);
    expect(client.listContentAttachmentEmbeddings).toHaveBeenCalledWith("cv_1", "att_1", { limit: 10 });
  });

  test("contents attachments download writes raw bytes to stdout", async () => {
    const { io, client } = await ok(["contents", "attachments", "download", "cv_1", "att_1"]);
    expect(client.downloadContentAttachment).toHaveBeenCalledWith("cv_1", "att_1");
    expect(io.stdoutBytes.toString("utf8")).toBe("attachment-bytes");
  });

  test("contents attachments download --output saves the file", async () => {
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "seclai-cli-"));
    const outPath = path.join(tmpDir, "att.bin");
    try {
      const { io } = await ok(["contents", "attachments", "download", "cv_1", "att_1", "--output", outPath]);
      expect(await readFile(outPath, "utf8")).toBe("attachment-bytes");
      expect(JSON.parse(io.stdout)).toEqual({ saved: outPath, bytes: 16 });
    } finally {
      await rm(tmpDir, { recursive: true, force: true });
    }
  });

  test.each([
    [["contents", "attachments", "download", "cv_1", "att_1"]],
    [["agents", "runs", "download-attachment", "run_1", "att_1"]],
  ] as const)("%j refuses an empty --output before downloading", async (argv) => {
    const { io, client } = await invoke([...argv, "--output", ""]);
    expect(io.exitCode).toBe(1);
    expect(io.stderr).toContain("--output was given an empty value");
    expect(io.stdoutBytes.length).toBe(0);
    expect(client).toBeUndefined();
  });

  // --- Accepted attachments ---

  test("agents triggers accepted-attachments passes the body through", async () => {
    const body = { accepted_attachments: [{ name: "invoice", content_types: ["application/pdf"], max: 1 }] };
    const { client } = await ok([
      "agents", "triggers", "accepted-attachments", "agent_1", "trig_1", "--json", JSON.stringify(body),
    ]);
    expect(client.setAcceptedAttachments).toHaveBeenCalledWith("agent_1", "trig_1", body);
  });

  // --- Email source rejections ---

  test("sources email-rejections", async () => {
    const bare = await ok(["sources", "email-rejections", "src_1"]);
    expect(bare.client.listEmailSourceRejections).toHaveBeenCalledWith("src_1", {});

    const paged = await ok(["sources", "email-rejections", "src_1", "--limit", "25"]);
    expect(paged.client.listEmailSourceRejections).toHaveBeenCalledWith("src_1", { limit: 25 });
  });

  // --- SDK 1.8.0: agent gallery and Slack triggers ---

  test("agents examples list omits every option not passed", async () => {
    const { client, io } = await ok(["agents", "examples", "list"]);
    expect(client.listAgentExamples).toHaveBeenCalledWith({});
    expect(JSON.parse(io.stdout)).toEqual({ data: [], pagination: {} });
  });

  test("agents examples list maps its options", async () => {
    const { client } = await ok([
      "agents", "examples", "list", "--query", "invoice", "--use-case", "finance", "--page", "2", "--limit", "5",
    ]);
    expect(client.listAgentExamples).toHaveBeenCalledWith({
      page: 2,
      limit: 5,
      query: "invoice",
      useCase: "finance",
    });
  });

  test.each([[["--query", ""]], [["--use-case", "  "]]])(
    "agents examples list refuses a blank filter: %j",
    async (flags) => {
      const { io, client } = await invoke(["agents", "examples", "list", ...flags]);
      expect(io.exitCode).not.toBe(0);
      expect(client).toBeUndefined();
    },
  );

  test("agents triggers slack-config passes the body through", async () => {
    const body = { mcp_client_id: "mcp_1", scope: "selected_channels", channel_ids: ["C1"], visibility: "private" };
    const { client } = await ok([
      "agents", "triggers", "slack-config", "agent_1", "trig_1", "--json", JSON.stringify(body),
    ]);
    expect(client.setSlackTriggerConfig).toHaveBeenCalledWith("agent_1", "trig_1", body);
  });

  test("agents triggers slack-config refuses a body that is not an object", async () => {
    const { io, client } = await invoke([
      "agents", "triggers", "slack-config", "agent_1", "trig_1", "--json", "[]",
    ]);
    expect(io.exitCode).toBe(1);
    expect(io.stderr).toContain("Expected a JSON object");
    expect(client?.setSlackTriggerConfig).not.toHaveBeenCalled();
  });

  // --- SDK 1.12.0: agent versions ---

  test.each<[string[], keyof SeclaiMock, unknown[]]>([
    [["agents", "versions", "list", "a1"], "listAgentVersions", ["a1", {}]],
    [["agents", "versions", "list", "a1", "--page", "2", "--limit", "5"], "listAgentVersions", ["a1", { page: 2, limit: 5 }]],
    [["agents", "versions", "history", "a1"], "listAgentVersionHistory", ["a1", {}]],
    [["agents", "versions", "history", "a1", "--page", "2", "--limit", "5"], "listAgentVersionHistory", ["a1", { page: 2, limit: 5 }]],
    [["agents", "versions", "promote", "a1", "v1"], "promoteAgentVersion", ["a1", "v1"]],
    [["agents", "versions", "tags", "list"], "listVersionTagNames", [{}]],
    [["agents", "versions", "tags", "list", "--page", "2", "--limit", "5"], "listVersionTagNames", [{ page: 2, limit: 5 }]],
    [["agents", "versions", "tags", "set", "a1", "staging", "v1"], "setAgentVersionTag", ["a1", "staging", "v1"]],
    [["agents", "versions", "tags", "remove", "a1", "staging"], "removeAgentVersionTag", ["a1", "staging"]],
  ])("%j calls %s and prints its result", async (args, method, expected) => {
    const { client, io } = await ok(args);
    expect(client[method]).toHaveBeenCalledTimes(1);
    expect(client[method]).toHaveBeenCalledWith(...expected);
    expect(JSON.parse(io.stdout)).toEqual({ data: [] });
  });

  test.each<[string[], keyof SeclaiMock, unknown[]]>([
    [["agents", "def", "get", "a1"], "getAgentDefinition", ["a1", { versionId: "v1" }]],
    [["agents", "runs", "list", "a1"], "listAgentRuns", ["a1", { versionId: "v1" }]],
    [["alerts", "list"], "listAlerts", [{ versionId: "v1" }]],
    [["evals", "results", "list", "c1"], "listEvaluationResults", ["c1", { versionId: "v1" }]],
    [["evals", "agent-results", "a1"], "listAgentEvaluationResults", ["a1", { versionId: "v1" }]],
    [["evals", "agent-runs", "a1"], "listEvaluationRuns", ["a1", { versionId: "v1" }]],
  ])("%j passes --version-id", async (args, method, expected) => {
    const { client } = await ok([...args, "--version-id", "v1"]);
    expect(client[method]).toHaveBeenCalledWith(...expected);
  });

  test.each([
    [["agents", "versions", "tags", "set", "a1", "..", "v1"]],
    [["agents", "versions", "tags", "remove", "a1", ".."]],
    [["agents", "versions", "tags", "remove", "a1", "."]],
  ])("%j refuses a tag that is not a name", async (argv) => {
    const { io, client } = await invoke(argv);
    expect(io.exitCode).not.toBe(0);
    expect(io.stderr).toContain("A tag starts with a letter or digit.");
    expect(client).toBeUndefined();
  });

  test.each([[[]], [["--stream"]], [["--poll"]], [["--events"]]])("agents run %j sends version_id from the body", async (mode) => {
    const body = { input: "hi", version_id: "staging" };
    const { client } = await ok(["agents", "run", "a1", "--json", JSON.stringify(body), ...mode]);
    const calls = [client.runAgent, client.runStreamingAgentAndWait, client.runAgentAndPoll, client.runStreamingAgent].flatMap(
      (m) => m.mock.calls,
    );
    expect(calls).toHaveLength(1);
    expect(calls[0]?.slice(0, 2)).toEqual(["a1", body]);
  });

  // --- SDK 1.9.0: metadata keys and agents run options ---

  test("agents triggers metadata-keys get calls getMetadataKeys", async () => {
    const { client, io } = await ok(["agents", "triggers", "metadata-keys", "get", "agent_1", "trig_1"]);
    expect(client.getMetadataKeys).toHaveBeenCalledWith("agent_1", "trig_1");
    expect(JSON.parse(io.stdout)).toEqual({ metadata_keys: [] });
  });

  test("agents triggers metadata-keys set passes the body through", async () => {
    const body = { metadata_keys: [{ key: "customer_id", origin: "custom", required: true }, { key: "region", origin: "custom" }] };
    const { client } = await ok([
      "agents", "triggers", "metadata-keys", "set", "agent_1", "trig_1", "--json", JSON.stringify(body),
    ]);
    expect(client.setMetadataKeys).toHaveBeenCalledWith("agent_1", "trig_1", body);
  });

  test("agents triggers metadata-keys set refuses a body that is not an object", async () => {
    const { io, client } = await invoke([
      "agents", "triggers", "metadata-keys", "set", "agent_1", "trig_1", "--json", "[]",
    ]);
    expect(io.exitCode).toBe(1);
    expect(io.stderr).toContain("Expected a JSON object");
    expect(client?.setMetadataKeys).not.toHaveBeenCalled();
  });

  test("agents run --stream prints the unfinished run to stderr when it gives up", async () => {
    const sdk = await import("@seclai/sdk");
    const run = { run_id: "run_1", status: "processing", output: "the answer", result_reported_at: "2026-11-06T00:00:00Z" };
    mockState.nextRunError = new (sdk as any).SeclaiStreamingError("Stream ended before the run finished; see `run`.", "run_1", run);
    const { io } = await invoke(["agents", "run", "a1", "--json", '{"input":"hi"}', "--stream", "--throw-on-incomplete"]);
    expect(io.exitCode).toBe(1);
    expect(io.stdout).toBe("");
    const [first, ...rest] = io.stderr.split("\n");
    expect(first).toBe("SeclaiStreamingError: Stream ended before the run finished; see `run`.");
    expect(JSON.parse(rest.join("\n"))).toEqual(run);
  });

  test("agents run --poll prints the latest run to stderr when it times out", async () => {
    const sdk = await import("@seclai/sdk");
    const run = { run_id: "run_3", status: "processing", output: null };
    mockState.nextRunError = new (sdk as any).SeclaiStreamingError("Polling timed out after 50ms.", "run_3", run);
    const { io } = await invoke(["agents", "run", "a1", "--json", '{"input":"hi"}', "--poll", "--timeout-ms", "50"]);
    expect(io.exitCode).toBe(1);
    expect(io.stdout).toBe("");
    expect(io.stderr).toBe(`SeclaiStreamingError: Polling timed out after 50ms.\n${JSON.stringify(run, null, 2)}\n`);
  });

  test("kb metadata-key-stats calls getKnowledgeBaseMetadataKeyStats", async () => {
    const { client, io } = await ok(["kb", "metadata-key-stats", "kb_1"]);
    expect(client.getKnowledgeBaseMetadataKeyStats).toHaveBeenCalledWith("kb_1");
    expect(JSON.parse(io.stdout)).toEqual({ all_time: { keys: [] } });
  });

  test("agents run --poll sends no returnOnResult unless asked", async () => {
    const bare = await ok(["agents", "run", "a1", "--json", '{"input":"hi"}', "--poll"]);
    expect(bare.client.runAgentAndPoll).toHaveBeenCalledWith("a1", { input: "hi" }, {});

    const { client } = await ok([
      "agents", "run", "a1", "--json", '{"input":"hi"}', "--poll", "--timeout-ms", "900", "--return-on-result",
    ]);
    expect(client.runAgentAndPoll).toHaveBeenCalledWith("a1", { input: "hi" }, { timeoutMs: 900, returnOnResult: true });
  });

  test("agents run --stream sends no options unless asked", async () => {
    const bare = await ok(["agents", "run", "a1", "--json", '{"input":"hi"}', "--stream"]);
    expect(bare.client.runStreamingAgentAndWait).toHaveBeenCalledWith("a1", { input: "hi" }, {});
  });

  test("agents run --stream --return-on-result", async () => {
    const { client } = await ok(["agents", "run", "a1", "--json", '{"input":"hi"}', "--stream", "--return-on-result"]);
    expect(client.runStreamingAgentAndWait).toHaveBeenCalledWith("a1", { input: "hi" }, { returnOnResult: true });
  });

  test("agents run --stream --throw-on-incomplete", async () => {
    const { client } = await ok([
      "agents", "run", "a1", "--json", '{"input":"hi"}', "--stream", "--timeout-ms", "50", "--throw-on-incomplete",
    ]);
    expect(client.runStreamingAgentAndWait).toHaveBeenCalledWith(
      "a1",
      { input: "hi" },
      { timeoutMs: 50, throwOnIncomplete: true },
    );
  });

  test("agents run ignores --return-on-result and --throw-on-incomplete without the mode they apply to", async () => {
    const basic = await ok(["agents", "run", "a1", "--json", '{"input":"hi"}', "--return-on-result", "--throw-on-incomplete"]);
    expect(basic.client.runAgent).toHaveBeenCalledWith("a1", { input: "hi" });

    const poll = await ok(["agents", "run", "a1", "--json", '{"input":"hi"}', "--poll", "--throw-on-incomplete"]);
    expect(poll.client.runAgentAndPoll).toHaveBeenCalledWith("a1", { input: "hi" }, {});
  });

  // --- SDK 1.8.0: query filters the API declares ---

  test("evals results list sends its filters", async () => {
    const bare = await ok(["evals", "results", "list", "crit_1"]);
    expect(bare.client.listEvaluationResults).toHaveBeenCalledWith("crit_1", {});

    const { client } = await ok([
      "evals", "results", "list", "crit_1", "--status", "failed", "--flagged-only",
      "--time-from", "2026-10-01T00:00:00Z", "--time-to", "2026-10-31T00:00:00Z",
    ]);
    expect(client.listEvaluationResults).toHaveBeenCalledWith("crit_1", {
      status: "failed",
      flaggedOnly: true,
      timeFrom: "2026-10-01T00:00:00Z",
      timeTo: "2026-10-31T00:00:00Z",
    });
  });

  test("evals agent-results and agent-runs send their filters", async () => {
    const results = await ok([
      "evals", "agent-results", "agent_1", "--step", "step_1", "--flagged-only", "--status", "passed",
    ]);
    expect(results.client.listAgentEvaluationResults).toHaveBeenCalledWith("agent_1", {
      status: "passed",
      flaggedOnly: true,
      step: "step_1",
    });

    const runs = await ok(["evals", "agent-runs", "agent_1", "--step", "step_1", "--time-from", "2026-10-01"]);
    expect(runs.client.listEvaluationRuns).toHaveBeenCalledWith("agent_1", {
      timeFrom: "2026-10-01",
      step: "step_1",
    });

    const bare = await ok(["evals", "agent-runs", "agent_1"]);
    expect(bare.client.listEvaluationRuns).toHaveBeenCalledWith("agent_1", {});
  });

  test("evals compatible-runs sends --started-after", async () => {
    const { client } = await ok(["evals", "compatible-runs", "crit_1", "--started-after", "2026-10-01T00:00:00Z"]);
    expect(client.listCompatibleRuns).toHaveBeenCalledWith("crit_1", { startedAfter: "2026-10-01T00:00:00Z" });
  });

  test("evals non-manual-summary takes an optional agent and a date range", async () => {
    const one = await ok(["evals", "non-manual-summary", "agent_1"]);
    expect(one.client.getNonManualEvaluationSummary).toHaveBeenCalledWith("agent_1", {});

    const account = await ok(["evals", "non-manual-summary", "--days", "7"]);
    expect(account.client.getNonManualEvaluationSummary).toHaveBeenCalledWith(undefined, { days: 7 });

    const range = await ok([
      "evals", "non-manual-summary", "agent_1", "--start-date", "2026-10-01", "--end-date", "2026-10-15",
    ]);
    expect(range.client.getNonManualEvaluationSummary).toHaveBeenCalledWith("agent_1", {
      startDate: "2026-10-01",
      endDate: "2026-10-15",
    });
  });

  test("date ranges accept the boundaries the guards allow", async () => {
    const startOnly = await ok(["evals", "non-manual-summary", "--start-date", "2026-10-01"]);
    expect(startOnly.client.getNonManualEvaluationSummary).toHaveBeenCalledWith(undefined, { startDate: "2026-10-01" });

    const sameDay = await ok(["evals", "non-manual-summary", "--start-date", "2026-10-01", "--end-date", "2026-10-01"]);
    expect(sameDay.client.getNonManualEvaluationSummary).toHaveBeenCalledWith(undefined, {
      startDate: "2026-10-01",
      endDate: "2026-10-01",
    });

    const memorySameDay = await ok(["memory", "stats", "mb_1", "--start-date", "2026-10-01", "--end-date", "2026-10-01"]);
    expect(memorySameDay.client.getMemoryBankStats).toHaveBeenCalledWith("mb_1", {
      startDate: "2026-10-01",
      endDate: "2026-10-01",
    });
  });

  test("evals non-manual-summary passes an inverted date range through to the API", async () => {
    const { client } = await ok(["evals", "non-manual-summary", "--start-date", "2026-10-31", "--end-date", "2026-10-01"]);
    expect(client.getNonManualEvaluationSummary).toHaveBeenCalledWith(undefined, {
      startDate: "2026-10-31",
      endDate: "2026-10-01",
    });
  });

  test("evals non-manual-summary refuses --end-date without --start-date", async () => {
    const { io, client } = await invoke(["evals", "non-manual-summary", "--end-date", "2026-10-15"]);
    expect(io.exitCode).toBe(1);
    expect(io.stderr).toContain("--end-date needs --start-date");
    expect(client).toBeUndefined();
  });

  test.each([
    [["evals", "non-manual-summary", "--days", "7", "--start-date", "2026-10-01"], "not both"],
    [["memory", "stats", "mb_1", "--days", "7", "--start-date", "2026-10-01", "--end-date", "2026-10-15"], "not both"],
  ])("refuses a date range the API would ignore: %j", async (argv, message) => {
    const { io, client } = await invoke(argv);
    expect(io.exitCode).toBe(1);
    expect(io.stderr).toContain(message);
    expect(client).toBeUndefined();
  });

  test.each([["2026/10/01"], ["yesterday"], [""]])("a date flag refuses %j", async (value) => {
    const { io, client } = await invoke(["evals", "non-manual-summary", "--start-date", value]);
    expect(io.exitCode).not.toBe(0);
    expect(io.stderr).toContain("YYYY-MM-DD");
    expect(client).toBeUndefined();
  });

  test("memory stats takes a date range only as a pair", async () => {
    const days = await ok(["memory", "stats", "mb_1", "--days", "14"]);
    expect(days.client.getMemoryBankStats).toHaveBeenCalledWith("mb_1", { days: 14 });

    const pair = await ok(["memory", "stats", "mb_1", "--start-date", "2026-10-01", "--end-date", "2026-10-15"]);
    expect(pair.client.getMemoryBankStats).toHaveBeenCalledWith("mb_1", {
      startDate: "2026-10-01",
      endDate: "2026-10-15",
    });

    const lone = await invoke(["memory", "stats", "mb_1", "--start-date", "2026-10-01"]);
    expect(lone.io.exitCode).toBe(1);
    expect(lone.io.stderr).toContain("together");
    expect(lone.client).toBeUndefined();
  });

  test("memory list sends --type", async () => {
    const { client } = await ok(["memory", "list", "--type", "conversation"]);
    expect(client.listMemoryBanks).toHaveBeenCalledWith({ type: "conversation" });
  });

  test("memory ai last and ai memory-history page by limit and offset", async () => {
    const bare = await ok(["memory", "ai", "last"]);
    expect(bare.client.getMemoryBankAiLastConversation).toHaveBeenCalledWith({});

    const last = await ok(["memory", "ai", "last", "--limit", "10", "--offset", "5"]);
    expect(last.client.getMemoryBankAiLastConversation).toHaveBeenCalledWith({ limit: 10, offset: 5 });

    const history = await ok(["ai", "memory-history", "--limit", "3"]);
    expect(history.client.getAiAssistantMemoryBankHistory).toHaveBeenCalledWith({ limit: 3 });
  });

  test("alerts list sends its filters", async () => {
    const { client } = await ok([
      "alerts", "list", "--agent-id", "agent_1", "--source-connection-id", "sc_1",
      "--time-from", "2026-10-01T00:00:00Z", "--time-to", "2026-10-02T00:00:00Z",
    ]);
    expect(client.listAlerts).toHaveBeenCalledWith({
      agentId: "agent_1",
      sourceConnectionId: "sc_1",
      timeFrom: "2026-10-01T00:00:00Z",
      timeTo: "2026-10-02T00:00:00Z",
    });
  });

  test("alerts list refuses a blank --agent-id rather than widening the listing", async () => {
    const { io, client } = await invoke(["alerts", "list", "--agent-id", ""]);
    expect(io.exitCode).not.toBe(0);
    expect(io.stderr).toContain("--agent-id");
    expect(client).toBeUndefined();
  });

  test("alerts configs list and prefs list send their filters", async () => {
    const configs = await ok(["alerts", "configs", "list", "--scope", "source", "--agent-id", "agent_1"]);
    expect(configs.client.listAlertConfigs).toHaveBeenCalledWith({ agentId: "agent_1", scope: "source" });

    const prefsBare = await ok(["alerts", "prefs", "list"]);
    expect(prefsBare.client.listOrganizationAlertPreferences).toHaveBeenCalledWith({});

    const prefs = await ok(["alerts", "prefs", "list", "--organization-id", "org_1", "--include-defaults"]);
    expect(prefs.client.listOrganizationAlertPreferences).toHaveBeenCalledWith({
      organizationId: "org_1",
      includeDefaults: true,
    });
  });

  test("governance ai list sends --limit", async () => {
    const bare = await ok(["governance", "ai", "list"]);
    expect(bare.client.listGovernanceAiConversations).toHaveBeenCalledWith({});

    const limited = await ok(["governance", "ai", "list", "--limit", "5"]);
    expect(limited.client.listGovernanceAiConversations).toHaveBeenCalledWith({ limit: 5 });
  });

  test("models alerts list and recommendations send their filters", async () => {
    const alerts = await ok(["models", "alerts", "list", "--agent-id", "agent_1", "--unread-only"]);
    expect(alerts.client.listModelAlerts).toHaveBeenCalledWith({ agentId: "agent_1", unreadOnly: true });

    const recs = await ok([
      "models", "recommendations", "model_1", "--require-tool-use", "--require-structured-output",
      "--require-thinking", "--min-context-tokens", "100000", "--min-output-tokens", "8000",
    ]);
    expect(recs.client.getModelRecommendations).toHaveBeenCalledWith("model_1", {
      requireToolUse: true,
      requireStructuredOutput: true,
      requireThinking: true,
      minContextTokens: 100000,
      minOutputTokens: 8000,
    });
  });

  test("solutions list sends --search", async () => {
    const { client } = await ok(["solutions", "list", "--search", "support"]);
    expect(client.listSolutions).toHaveBeenCalledWith({ search: "support" });
  });
});

describe("seclai CLI — downloads (#15) and refused input (#17)", () => {
  async function invoke(argv: string[]) {
    const { runCli } = await importCli();
    const io = makeRuntime();
    const before = mockState.instances.length;
    await runCli(["node", "seclai", "--api-key", "k", ...argv], io.rt);
    const client = mockState.instances.slice(before).pop();
    return { io, client };
  }

  async function ok(argv: string[]) {
    const { io, client } = await invoke(argv);
    expect(io.stderr).toBe("");
    expect(io.exitCode).toBe(0);
    return { io, client: client as SeclaiMock };
  }

  // A zip header followed by bytes that are not valid UTF-8. Decoding them as
  // text replaces each invalid sequence, so a corrupted copy differs in length.
  const BINARY = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0xff, 0xfe, 0x80, 0xc3, 0x28, 0x00, 0xa0, 0xa1]);

  const DOWNLOADS = [
    ["sources", "exports", "download", "src_1", "exp_1"],
    ["agents", "runs", "download-attachment", "run_1", "att_1"],
    ["contents", "attachments", "download", "cv_1", "att_1"],
  ] as const;

  test.each(DOWNLOADS)("%s %s %s writes the exact bytes to stdout", async (...argv) => {
    mockState.nextDownload = new Response(BINARY);
    const { io } = await ok([...argv]);
    expect(io.stdout).toBe("");
    expect(Buffer.compare(io.stdoutBytes, Buffer.from(BINARY))).toBe(0);
  });

  test.each(DOWNLOADS)("%s %s %s --output writes the exact bytes and prints {saved, bytes}", async (...argv) => {
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "seclai-cli-"));
    const outPath = path.join(tmpDir, "export.zip");
    try {
      mockState.nextDownload = new Response(BINARY);
      const { io } = await ok([...argv, "--output", outPath]);
      expect(Buffer.compare(await readFile(outPath), Buffer.from(BINARY))).toBe(0);
      expect(JSON.parse(io.stdout)).toEqual({ saved: outPath, bytes: BINARY.length });
    } finally {
      await rm(tmpDir, { recursive: true, force: true });
    }
  });

  test.each(DOWNLOADS)("%s %s %s --output - writes the exact bytes to stdout and no file", async (...argv) => {
    const cwd = process.cwd();
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "seclai-cli-"));
    try {
      process.chdir(tmpDir);
      mockState.nextDownload = new Response(BINARY);
      const { io } = await ok([...argv, "--output", "-"]);
      expect(io.stdout).toBe("");
      expect(Buffer.compare(io.stdoutBytes, Buffer.from(BINARY))).toBe(0);
      expect(existsSync(path.join(tmpDir, "-"))).toBe(false);
    } finally {
      process.chdir(cwd);
      await rm(tmpDir, { recursive: true, force: true });
    }
  });

  test.each(DOWNLOADS)("%s %s %s streams to stdout instead of reading the whole body first", async (...argv) => {
    const { runCli } = await importCli();
    const io = makeRuntime();
    const chunks = [new Uint8Array([1, 2]), new Uint8Array([3, 4])];
    let pulls = 0;
    // highWaterMark 0: the body is pulled only while a read is waiting. Each
    // chunk after the first is offered only once the previous one reached
    // stdout, so a command that buffers the whole body fails here.
    mockState.nextDownload = new Response(
      new ReadableStream<Uint8Array>(
        {
          pull(controller) {
            if (pulls > 0 && io.stdoutBytes.length < pulls * 2) {
              controller.error(new Error("the body was read before the last chunk was written"));
              return;
            }
            const next = chunks[pulls++];
            if (next) controller.enqueue(next);
            else controller.close();
          },
        },
        { highWaterMark: 0 },
      ),
    );
    await runCli(["node", "seclai", "--api-key", "k", ...argv], io.rt);
    expect(io.stderr).toBe("");
    expect(io.exitCode).toBe(0);
    expect([...io.stdoutBytes]).toEqual([1, 2, 3, 4]);
  });

  test.each(DOWNLOADS)("%s %s %s --output fails with exit 1 and no summary when the transfer fails", async (...argv) => {
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "seclai-cli-"));
    const outPath = path.join(tmpDir, "export.zip");
    try {
      let sent = false;
      mockState.nextDownload = new Response(
        new ReadableStream<Uint8Array>({
          pull(controller) {
            if (!sent) {
              sent = true;
              controller.enqueue(BINARY);
            } else {
              controller.error(new Error("connection reset"));
            }
          },
        }),
      );
      const { io } = await invoke([...argv, "--output", outPath]);
      expect(io.exitCode).toBe(1);
      expect(io.stderr).toContain("connection reset");
      expect(io.stdout).toBe("");
    } finally {
      await rm(tmpDir, { recursive: true, force: true });
    }
  });

  // Root writes through a read-only mode, so the refusal can't be seen there.
  test.skipIf(process.getuid?.() === 0)("--output refuses a target the user made read-only, as 1.9.1 did", async () => {
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "seclai-cli-"));
    const outPath = path.join(tmpDir, "report.parquet");
    try {
      await writeFile(outPath, "keep me");
      await chmod(outPath, 0o444);
      mockState.nextDownload = new Response(BINARY);
      const { io } = await invoke(["sources", "exports", "download", "src_1", "exp_1", "--output", outPath]);
      expect(io.exitCode).toBe(1);
      expect(io.stderr).toContain("EACCES");
      expect(await readFile(outPath, "utf8")).toBe("keep me");
    } finally {
      await chmod(outPath, 0o644).catch(() => undefined);
      await rm(tmpDir, { recursive: true, force: true });
    }
  });

  test.each(DOWNLOADS)("%s %s %s --output /dev/null writes to the device", async (...argv) => {
    mockState.nextDownload = new Response(BINARY);
    const { io } = await ok([...argv, "--output", "/dev/null"]);
    expect(JSON.parse(io.stdout)).toEqual({ saved: "/dev/null", bytes: BINARY.length });
  });

  test("--output to a FIFO writes into the pipe instead of replacing it with a file", async () => {
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "seclai-cli-"));
    const fifo = path.join(tmpDir, "pipe");
    const reader = (() => {
      execFileSync("mkfifo", [fifo]);
      // `cat` holds the read end open, as a consumer of the pipe would.
      const child = spawn("cat", [fifo]);
      const out: Buffer[] = [];
      child.stdout.on("data", (b: Buffer) => out.push(b));
      const done = new Promise<void>((resolve) => child.on("exit", () => resolve()));
      return { child, out, done };
    })();
    try {
      mockState.nextDownload = new Response(BINARY);
      const { io } = await invoke(["sources", "exports", "download", "src_1", "exp_1", "--output", fifo]);
      const finished = await Promise.race([
        reader.done.then(() => true),
        new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 2000)),
      ]);
      expect(io.stderr).toBe("");
      expect((await lstat(fifo)).isFIFO()).toBe(true);
      expect(finished).toBe(true);
      expect(Buffer.compare(Buffer.concat(reader.out), Buffer.from(BINARY))).toBe(0);
    } finally {
      reader.child.kill();
      await rm(tmpDir, { recursive: true, force: true });
    }
  });

  test("--output to a symbolic link writes through it and leaves the link in place", async () => {
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "seclai-cli-"));
    const target = path.join(tmpDir, "real.zip");
    const link = path.join(tmpDir, "link.zip");
    try {
      await writeFile(target, "previous download");
      await symlink(target, link);
      mockState.nextDownload = new Response(BINARY);
      const { io } = await ok(["sources", "exports", "download", "src_1", "exp_1", "--output", link]);
      expect(JSON.parse(io.stdout)).toEqual({ saved: link, bytes: BINARY.length });
      expect((await lstat(link)).isSymbolicLink()).toBe(true);
      expect(Buffer.compare(await readFile(target), Buffer.from(BINARY))).toBe(0);
    } finally {
      await rm(tmpDir, { recursive: true, force: true });
    }
  });

  test("--output into a directory that refuses new files writes the existing target directly", async () => {
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "seclai-cli-"));
    const outPath = path.join(tmpDir, "export.zip");
    try {
      await writeFile(outPath, "previous download");
      await chmod(tmpDir, 0o555); // the file stays writable; the directory takes no new entry
      mockState.nextDownload = new Response(BINARY);
      const { io } = await ok(["sources", "exports", "download", "src_1", "exp_1", "--output", outPath]);
      expect(JSON.parse(io.stdout)).toEqual({ saved: outPath, bytes: BINARY.length });
      expect(Buffer.compare(await readFile(outPath), Buffer.from(BINARY))).toBe(0);
    } finally {
      await chmod(tmpDir, 0o755);
      await rm(tmpDir, { recursive: true, force: true });
    }
  });

  test("--output into a missing directory names the --output path in the error", async () => {
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "seclai-cli-"));
    const outPath = path.join(tmpDir, "nodir", "export.zip");
    try {
      mockState.nextDownload = new Response(BINARY);
      const { io } = await invoke(["sources", "exports", "download", "src_1", "exp_1", "--output", outPath]);
      expect(io.exitCode).toBe(1);
      expect(io.stderr).toContain(`'${outPath}'`);
    } finally {
      await rm(tmpDir, { recursive: true, force: true });
    }
  });

  test("sources exports download refuses an empty --output before downloading", async () => {
    const { io, client } = await invoke(["sources", "exports", "download", "src_1", "exp_1", "--output", ""]);
    expect(io.exitCode).toBe(1);
    expect(io.stderr).toContain("--output was given an empty value");
    expect(client).toBeUndefined();
  });

  // --- #17 item 1: blank positional IDs ---

  test.each([
    [["agents", "get", ""]],
    [["sources", "get", " "]],
    [["kb", "get", ""]],
    [["memory", "get", "\t"]],
    [["solutions", "get", ""]],
    [["alerts", "get", ""]],
    [["contents", "attachments", "download", "cv_1", ""]],
    [["evals", "non-manual-summary", " "]],
  ])("%j refuses a blank ID before building a client", async (argv) => {
    const { io, client } = await invoke(argv);
    expect(io.exitCode).not.toBe(0);
    expect(io.stderr).toContain("Expected an ID, not an empty string.");
    expect(client).toBeUndefined();
  });

  test("every positional <…Id> argument refuses a blank value", async () => {
    const { createProgram } = await importCli();
    const ids: string[] = [];
    const walk = (cmd: Command, trail: string): void => {
      // Commander sets parseArg on an Argument but its typings declare it on Option only.
      for (const arg of cmd.registeredArguments as ReadonlyArray<
        Command["registeredArguments"][number] & { parseArg?: (value: string, previous: unknown) => unknown }
      >) {
        if (!/Id$/.test(arg.name())) continue;
        ids.push(`${trail} <${arg.name()}>`);
        expect(arg.parseArg, `${trail} <${arg.name()}>`).toBeDefined();
        expect(() => arg.parseArg?.("  ", undefined), `${trail} <${arg.name()}>`).toThrow(
          "Expected an ID, not an empty string.",
        );
        expect(arg.parseArg?.("id_1", undefined)).toBe("id_1");
      }
      for (const sub of cmd.commands) walk(sub, `${trail} ${sub.name()}`);
    };
    walk(createProgram(makeRuntime().rt), "seclai");
    expect(ids.length).toBeGreaterThanOrEqual(147);
  });

  // --- #17 item 2: blank filters ---

  test.each([
    [["alerts", "list", "--status", ""], "listAlerts"],
    [["agents", "runs", "list", "agent_1", "--status", ""], "listAgentRuns"],
    [["models", "experiments", "list", "--start-date", "", "--end-date", "2026-10-01"], "listExperiments"],
    [["models", "experiments", "list", "--start-date", "2026-10-01", "--end-date", ""], "listExperiments"],
    [["email", "inbound", "rejections", "--agent-id", ""], "listInboundEmailRejections"],
    [["email", "optouts", "list", "--agent-id", " "], "listAgentEmailOptOuts"],
    [["models", "list", "--provider", ""], "listModels"],
    [["models", "list", "--supports-input-media", ""], "listModels"],
    [["models", "list", "--supports-output-media", ""], "listModels"],
    [["models", "embedders", "--supports-input-media", ""], "listEmbeddingModels"],
    [["search", "--query", "q", "--entity-type", ""], "search"],
    [["agents", "ai", "history", "agent_1", "--step-type", "llm", "--step-id", ""], "getAgentAiConversationHistory"],
    [["sources", "contents", "list", "src_1", "--status", ""], "listSourceContents"],
    [["agents", "def", "get", "a1", "--version-id", ""], "getAgentDefinition"],
    [["agents", "runs", "list", "a1", "--version-id", ""], "listAgentRuns"],
    [["alerts", "list", "--version-id", ""], "listAlerts"],
    [["evals", "results", "list", "c1", "--version-id", ""], "listEvaluationResults"],
    [["evals", "agent-results", "a1", "--version-id", ""], "listAgentEvaluationResults"],
    [["evals", "agent-runs", "a1", "--version-id", ""], "listEvaluationRuns"],
    [["agents", "versions", "tags", "set", "a1", "", "v1"], "setAgentVersionTag"],
    [["agents", "versions", "tags", "remove", "a1", " "], "removeAgentVersionTag"],
  ] as const)("%j refuses a blank filter", async (argv, method) => {
    const { io, client } = await invoke([...argv]);
    expect(io.exitCode).not.toBe(0);
    expect(io.stderr).toMatch(/Expected (a value|a date)/);
    if (client) expect(client[method]).not.toHaveBeenCalled();
  });

  test("agents run --events --event-filter keeps only the named events", async () => {
    mockState.nextEvents = [
      { event: "init", data: { status: "pending" } },
      { event: "stream_token", data: "hi" },
      { event: "done", data: { status: "completed" } },
    ];
    const { io } = await ok(["agents", "run", "agent_1", "--json", "{}", "--events", "--event-filter", "init, done"]);
    expect(io.stdout.trim().split("\n").map((l) => JSON.parse(l).event)).toEqual(["init", "done"]);
  });

  test("agents run --events --output status prints one line per event from the event's own fields", async () => {
    // Shapes as the server sends them: the run events from
    // backend/api/src/api/routers/api/agents.py, the stream_* events from
    // backend/api/src/api/services/agent_run_events.py.
    mockState.nextEvents = [
      { event: "init", data: { run_id: "r1", status: "pending" } },
      { event: "status", data: { run_id: "r1", status: "processing" } },
      { event: "step_progress", data: { run_id: "r1", step_id: "s1" } },
      { event: "stream_token", data: { step_id: "s1", token: "Hello", seq: 1 } },
      { event: "stream_token", data: { step_id: "s1", token: "x".repeat(70), seq: 2 } },
      { event: "stream_reasoning", data: { text: "Thinking" } },
      { event: "stream_commentary", data: { phase: "plan", message: "m", text: "Planning" } },
      { event: "result", data: { run_id: "r1", status: "processing", output: "Hello" } },
      { event: "done", data: { run_id: "r1", status: "completed" } },
    ];
    const { io } = await ok(["agents", "run", "agent_1", "--json", "{}", "--events", "--output", "status"]);
    expect(io.stdout).toBe(
      [
        "init: pending",
        "status: processing",
        "step_progress",
        'stream_token: "Hello"',
        `stream_token: "${"x".repeat(60)}…"`,
        'stream_reasoning: "Thinking"',
        'stream_commentary: "Planning"',
        "result: processing",
        "done: completed",
        "",
      ].join("\n"),
    );
  });

  test("agents run --events --output status cuts the excerpt by code point, never inside an emoji", async () => {
    const text = `${"a".repeat(59)}😀tail`;
    mockState.nextEvents = [{ event: "stream_token", data: { step_id: "s1", token: text, seq: 1 } }];
    const { io } = await ok(["agents", "run", "agent_1", "--json", "{}", "--events", "--output", "status"]);
    expect(io.stdout).toBe(`stream_token: "${"a".repeat(59)}😀…"\n`);
  });

  test("agents run --events --output status names an error's message, and a bare timeout", async () => {
    mockState.nextEvents = [
      { event: "error", data: { run_id: "r1", error: "step failed" } },
      { event: "timeout", data: { run_id: "r1" } },
    ];
    const { io } = await ok(["agents", "run", "agent_1", "--json", "{}", "--events", "--output", "status"]);
    expect(io.stdout).toBe("error: step failed\ntimeout\n");
  });

  test.each([[""], [","], [" , "]])("agents run --event-filter %j is refused: it names no event", async (value) => {
    const { io, client } = await invoke(["agents", "run", "agent_1", "--json", "{}", "--events", "--event-filter", value]);
    expect(io.exitCode).not.toBe(0);
    expect(io.stderr).toContain("Expected one or more event names, separated by commas.");
    expect(client).toBeUndefined();
  });

  test("agents run --event-filter drops blank entries from a list", async () => {
    mockState.nextEvents = [
      { event: "init", data: { status: "pending" } },
      { event: "done", data: { status: "completed" } },
    ];
    const { io } = await ok(["agents", "run", "agent_1", "--json", "{}", "--events", "--event-filter", ",done,"]);
    expect(io.stdout.trim().split("\n").map((l) => JSON.parse(l).event)).toEqual(["done"]);
  });

  // --- #17 item 3: models experiments list date range ---

  test("models experiments list sends --days, or the two dates together", async () => {
    const days = await ok(["models", "experiments", "list", "--days", "7", "--limit", "5"]);
    expect(days.client.listExperiments).toHaveBeenCalledWith({ days: 7, limit: 5 });

    const range = await ok(["models", "experiments", "list", "--start-date", "2026-10-01", "--end-date", "2026-10-15"]);
    expect(range.client.listExperiments).toHaveBeenCalledWith({ startDate: "2026-10-01", endDate: "2026-10-15" });
  });

  test.each([
    [["--start-date", "2026-10-01"], "Pass --start-date and --end-date together, or neither."],
    [["--end-date", "2026-10-01"], "Pass --start-date and --end-date together, or neither."],
    [["--days", "7", "--start-date", "2026-10-01", "--end-date", "2026-10-15"], "Pass --days or the two dates, not both"],
    [["--start-date", "10/01/2026", "--end-date", "2026-10-15"], "Expected a date as YYYY-MM-DD."],
  ])("models experiments list %j is refused", async (flags, message) => {
    const { io, client } = await invoke(["models", "experiments", "list", ...flags]);
    expect(io.exitCode).not.toBe(0);
    expect(io.stderr).toContain(message);
    expect(client).toBeUndefined();
  });

  // --- #17 item 4: enum-valued flags ---

  test("agents run --output refuses a mode other than full, data or status", async () => {
    const { io, client } = await invoke(["agents", "run", "agent_1", "--json", "{}", "--events", "--output", "dat"]);
    expect(io.exitCode).not.toBe(0);
    expect(io.stderr).toContain("Allowed choices are full, data, status.");
    expect(client).toBeUndefined();
  });

  test.each([
    [["kb", "list"], "listKnowledgeBases"],
    [["memory", "list"], "listMemoryBanks"],
    [["solutions", "list"], "listSolutions"],
    [["sources", "list"], "listSources"],
    [["sources", "contents", "list", "src_1"], "listSourceContents"],
  ] as const)("%j --order takes asc or desc only", async (argv, method) => {
    const bad = await invoke([...argv, "--order", "descending"]);
    expect(bad.io.exitCode).not.toBe(0);
    expect(bad.io.stderr).toContain("Allowed choices are asc, desc.");
    expect(bad.client).toBeUndefined();

    const good = await ok([...argv, "--order", "desc", "--sort", "created_at"]);
    const call = good.client[method].mock.calls[0] ?? [];
    expect(call[call.length - 1]).toEqual({ order: "desc", sort: "created_at" });
  });
});
