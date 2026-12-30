"use client";

import { useEffect, type ComponentType } from "react";

export function withLogger<P extends object>(Component: ComponentType<P>, label: string) {
  return function LoggedComponent(props: P) {
    useEffect(() => {
      console.info(`[CampusLearn] ${label} mounted`);
      return () => console.info(`[CampusLearn] ${label} unmounted`);
    }, []);
    return <Component {...props}/>;
  };
}
