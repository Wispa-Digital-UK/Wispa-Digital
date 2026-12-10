"use client";

import { Component } from "react";
import type { PreviewBoundaryProps, PreviewBoundaryState } from "@/types/editor";

/**
 * Keeps one section's render error (say, half-typed content it can't handle yet) from blanking
 * the whole preview. The next edit tries the section again.
 */
export class PreviewBoundary extends Component<PreviewBoundaryProps, PreviewBoundaryState> {
  state: PreviewBoundaryState = { error: false, children: null };

  static getDerivedStateFromError() {
    return { error: true };
  }

  static getDerivedStateFromProps(props: PreviewBoundaryProps, state: PreviewBoundaryState) {
    return props.children === state.children ? null : { error: false, children: props.children };
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="mx-auto my-6 max-w-xl rounded-xl border border-dashed border-white/25 px-6 py-8 text-center font-mono text-xs text-white/70">
        This section can&rsquo;t show with its current settings. Keep editing, or undo the last change.
      </div>
    );
  }
}
