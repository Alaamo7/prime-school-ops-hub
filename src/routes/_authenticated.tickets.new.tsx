import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Paperclip } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { PageHeader } from "@/components/desk/PageHeader";
import { Panel } from "@/components/desk/Panel";
import { TFormMessage } from "@/components/desk/TFormMessage";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { DEPARTMENTS, LOCATIONS, TICKET_CATEGORIES, lookup, useDesk } from "@/data/desk-store";
import { SLA_HOURS } from "@/data/mock/reference";
import { useI18n } from "@/i18n/I18nProvider";
import type { TicketPriority } from "@/types/desk";

export const Route = createFileRoute("/_authenticated/tickets/new")({
  head: () => ({
    meta: [
      { title: "Create Ticket · Smart IT Service Desk" },
      { name: "description", content: "Report a school IT issue to the service desk team." },
      { property: "og:title", content: "Create Ticket · Smart IT Service Desk" },
      { property: "og:description", content: "Report a school IT issue to the service desk team." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CreateTicketPage,
});

const NO_ASSET = "none";
const PRIORITIES: TicketPriority[] = ["low", "medium", "high", "critical"];

const schema = z.object({
  subject: z.string().trim().min(5, "subjectMin").max(120, "subjectMax"),
  description: z.string().trim().min(10, "descriptionMin").max(2000, "descriptionMax"),
  categoryId: z.string().min(1, "choose"),
  priority: z.enum(["low", "medium", "high", "critical"]),
  requesterId: z.string().min(1, "choose"),
  departmentId: z.string().min(1, "choose"),
  locationId: z.string().min(1, "choose"),
  assetId: z.string(),
});
type FormValues = z.infer<typeof schema>;

function CreateTicketPage() {
  const { t, l } = useI18n();
  const { users, assets, loading, createTicket } = useDesk();
  const navigate = useNavigate();
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      subject: "",
      description: "",
      categoryId: "",
      priority: "medium",
      requesterId: "",
      departmentId: "",
      locationId: "",
      assetId: NO_ASSET,
    },
  });
  const priority = form.watch("priority");
  const ct = t.createTicket;

  if (loading) {
    return (
      <>
        <PageHeader title={ct.title} subtitle={ct.subtitle} />
        <p role="status" className="text-sm text-muted-foreground">
          {t.common.loading}
        </p>
      </>
    );
  }

  const onSubmit = async (values: FormValues) => {
    try {
      const ticket = await createTicket({
        ...values,
        assetId: values.assetId === NO_ASSET ? null : values.assetId,
      });
      toast.success(ct.success(ticket.id), { description: ct.successHint });
      await navigate({ to: "/tickets" });
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t.lang.label === "Switch to Arabic"
            ? "تعذر حفظ التذكرة."
            : "Could not save ticket.",
      );
    }
  };

  const select = (
    name: "categoryId" | "requesterId" | "departmentId" | "locationId",
    label: string,
    options: { value: string; label: string }[],
    extra?: { description?: string; onPick?: (v: string) => void },
  ) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <Select
            value={field.value}
            disabled={loading}
            onValueChange={(v) => {
              field.onChange(v);
              extra?.onPick?.(v);
            }}
          >
            <FormControl>
              <SelectTrigger onBlur={field.onBlur} className="bg-card" disabled={loading}>
                <SelectValue placeholder={t.common.select} />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {extra?.description && <FormDescription>{extra.description}</FormDescription>}
          <TFormMessage />
        </FormItem>
      )}
    />
  );

  return (
    <>
      <PageHeader title={ct.title} subtitle={ct.subtitle} />
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="grid gap-6 lg:grid-cols-3"
        >
          <div className="space-y-6 lg:col-span-2">
            <Panel title={ct.sectionDetails} bodyClassName="space-y-5">
              <FormField
                control={form.control}
                name="subject"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{ct.subject}</FormLabel>
                    <FormControl>
                      <Input placeholder={ct.subjectPlaceholder} maxLength={120} {...field} />
                    </FormControl>
                    <TFormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{ct.description}</FormLabel>
                    <FormControl>
                      <Textarea
                        rows={7}
                        placeholder={ct.descriptionPlaceholder}
                        maxLength={2000}
                        {...field}
                      />
                    </FormControl>
                    <TFormMessage />
                  </FormItem>
                )}
              />
              <div>
                <p className="mb-2 text-sm font-medium">
                  {ct.attachment}{" "}
                  <span className="font-normal text-muted-foreground">({t.common.optional})</span>
                </p>
                <div
                  aria-disabled="true"
                  className="flex flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed bg-surface-sunken px-4 py-8 text-center"
                >
                  <Paperclip className="size-5 text-muted-foreground" aria-hidden />
                  <p className="text-sm text-muted-foreground">{ct.attachmentPlaceholder}</p>
                  <p className="text-xs text-muted-foreground/80">{ct.attachmentFormats}</p>
                </div>
              </div>
            </Panel>
          </div>

          <div className="space-y-6">
            <Panel title={ct.sectionClassification} bodyClassName="space-y-5">
              {select(
                "categoryId",
                ct.category,
                TICKET_CATEGORIES.map((c) => ({ value: c.id, label: l(c.name) })),
              )}
              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{ct.priority}</FormLabel>
                    <Select value={field.value} disabled={loading} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className="bg-card" disabled={loading}>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {PRIORITIES.map((p) => (
                          <SelectItem key={p} value={p}>
                            {t.priority[p]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      {ct.priorityHint(SLA_HOURS[priority].resolution)}
                    </FormDescription>
                    <TFormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="assetId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {ct.relatedAsset}{" "}
                      <span className="font-normal text-muted-foreground">
                        ({t.common.optional})
                      </span>
                    </FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className="bg-card">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={NO_ASSET}>{t.common.none}</SelectItem>
                        {assets
                          .filter((a) => a.status !== "retired")
                          .map((a) => (
                            <SelectItem key={a.id} value={a.id}>
                              <span className="ltr-text font-mono text-xs text-muted-foreground">
                                {a.tag}
                              </span>{" "}
                              · {a.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>{ct.relatedAssetHint}</FormDescription>
                  </FormItem>
                )}
              />
            </Panel>

            <Panel title={ct.sectionLocation} bodyClassName="space-y-5">
              {select(
                "requesterId",
                ct.requester,
                users.filter((u) => u.active).map((u) => ({ value: u.id, label: u.name })),
                {
                  description: ct.requesterHint,
                  onPick: (id) => {
                    const dept = lookup.user(id)?.departmentId;
                    if (dept && !form.getValues("departmentId"))
                      form.setValue("departmentId", dept, { shouldValidate: true });
                  },
                },
              )}
              {select(
                "departmentId",
                ct.department,
                DEPARTMENTS.map((d) => ({ value: d.id, label: l(d.name) })),
              )}
              {select(
                "locationId",
                ct.location,
                LOCATIONS.map((x) => ({ value: x.id, label: l(x.name) })),
              )}
            </Panel>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => navigate({ to: "/tickets" })}>
                {t.common.cancel}
              </Button>
              <Button
                type="submit"
                disabled={form.formState.isSubmitting || form.formState.isSubmitSuccessful}
              >
                {ct.submit}
              </Button>
            </div>
          </div>
        </form>
      </Form>
    </>
  );
}
