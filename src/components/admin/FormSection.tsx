import { Card, CardBody, CardHeader } from "@/components/ui/card";
import type { FormSectionProps } from "@/types/admin";

/** A titled card that groups related form fields. */
export function FormSection({ title, description, children, className }: FormSectionProps) {
  return (
    <Card className={className}>
      <CardHeader title={title} description={description} />
      <CardBody className="space-y-5">{children}</CardBody>
    </Card>
  );
}
