// The part of the plugin API this plugin uses, as types only (the real context is `SandboxPluginContext` of
// `@arkenda/kit/plugin-api`, which is not published yet). A test fakes exactly this.
import type { NoteRef } from './select';
import type { View } from './view';

export interface Disposable {
  dispose(): void | Promise<void>;
}

export interface WidgetHandle extends Disposable {
  update(view: View): Promise<void>;
}

export interface Ctx {
  readonly notes: {
    /** `notes:read`: the most recently changed notes, 100 at most, without bodies. */
    recent(limit: number): Promise<readonly NoteRef[]>;
    /** `notes:read`: tells that something changed, not what. */
    onChange(listener: () => void): Promise<Disposable>;
  };
  readonly knowledge: {
    /** `notes:read`: the note a title names (case-insensitive), from the app's index. */
    resolveLink(target: string): Promise<{ readonly noteId: string; readonly title: string } | null>;
  };
  readonly dashboard: {
    /** `ui:widgets` */
    registerWidget(widget: {
      id: string;
      view: View;
      defaultSize?: { w: number; h: number };
      minSize?: { w: number; h: number };
      category?: 'time';
      places?: ('dashboard' | 'aside')[];
      defaultPlace?: 'dashboard' | 'aside';
    }): Promise<WidgetHandle>;
  };
  readonly settings: {
    /** `storage`, which the person may leave off: the widget then runs on its defaults. */
    registerFields(schema: unknown, onChange?: (values: Record<string, unknown>) => void): Promise<Disposable>;
    values(): Promise<Record<string, unknown>>;
  };
}
