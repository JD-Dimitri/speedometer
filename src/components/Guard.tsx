import { Component, type ReactNode } from 'react';
/** Une panne dans une partie de l'écran ne doit jamais vider toute l'application. */
export class Guard extends Component<{ name: string; children: ReactNode }, { failed: string | null }> {
  override state = { failed: null as string | null };
  static getDerivedStateFromError(e: unknown) { return { failed: e instanceof Error ? e.message : String(e) }; }
  override render() {
    return this.state.failed == null ? this.props.children
      : <section><p className="note" role="alert">{this.props.name} ne peut pas s’afficher sur ce navigateur ({this.state.failed}).</p></section>;
  }
}
