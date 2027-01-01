/**
 * Hook-related type definitions for the CODEVIGIL CLI.
 *
 * Used by git-hooks utilities, hook templates, and the hooks
 * command group (install, uninstall, status).
 */

/** Marker comment identifying CODEVIGIL-managed hooks */
export const HOOK_MARKER = '# CODEVIGIL-MANAGED-HOOK — do not edit';

/** Supported git hook types */
export type HookType = 'pre-commit' | 'commit-msg';

/** Result of a hook status check */
export interface HookStatus {
  type: HookType;
  installed: boolean;
  managedByCodeVigil: boolean;
  path: string;
}

/** Options for hook installation */
export interface HookInstallOptions {
  force?: boolean;
}

/** Result of install/uninstall operations */
export interface HookOperationResult {
  type: HookType;
  success: boolean;
  message: string;
  /** Previous hook content if backed up */
  backedUp?: boolean;
}
