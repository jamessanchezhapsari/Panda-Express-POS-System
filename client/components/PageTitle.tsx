import React, { PropsWithChildren, useEffect } from "react";

type Props = {
  title: string;
};

export default function PageTitle({ title, children }: PropsWithChildren<Props>) {
  useEffect(() => {
    const previous = document.title;
    document.title = title;
    return () => {
      document.title = previous;
    };
  }, [title]);

  return <>{children}</>;
}
