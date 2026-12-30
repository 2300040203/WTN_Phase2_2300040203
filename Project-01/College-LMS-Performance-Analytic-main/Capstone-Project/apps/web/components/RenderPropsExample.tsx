"use client";

import type { ReactNode } from "react";

type RenderPropsExampleProps = {
  data: Array<{ id: string; name: string }>;
  render: (item: { id: string; name: string }) => ReactNode;
};

export function RenderPropsExample({ data, render }: RenderPropsExampleProps) {
  return <>{data.map(item => <div key={item.id}>{render(item)}</div>)}</>;
}
