import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ASSET_CATEGORIES, DEPARTMENTS, LOCATIONS, useDesk } from "@/data/desk-store";
import { useI18n } from "@/i18n/I18nProvider";
import type { AssetStatus } from "@/types/desk";
import { TFormMessage } from "./TFormMessage";

const NO_USER = "none";
const STATUSES: AssetStatus[] = ["in_use", "in_stock", "in_repair", "retired"];

const text = (max: number) => z.string().trim().min(1, "required").max(max, "tooLong");
const schema = z.object({
  tag: z
    .string()
    .trim()
    .min(1, "required")
    .max(30, "tooLong")
    .regex(/^[A-Za-z0-9-]+$/, "tagFormat"),
  name: text(80),
  categoryId: z.string().min(1, "choose"),
  brand: text(40),
  model: text(60),
  serialNumber: text(40),
  departmentId: z.string().min(1, "choose"),
  locationId: z.string().min(1, "choose"),
  assignedUserId: z.string(),
  status: z.enum(["in_use", "in_stock", "in_repair", "retired"]),
});
type Values = z.infer<typeof schema>;

const DEFAULTS: Values = {
  tag: "",
  name: "",
  categoryId: "",
  brand: "",
  model: "",
  serialNumber: "",
  departmentId: "",
  locationId: "",
  assignedUserId: NO_USER,
  status: "in_use",
};

export function AddAssetDialog({ trigger }: { trigger: React.ReactNode }) {
  const { t, l } = useI18n();
  const { assets, users, createAsset } = useDesk();
  const [open, setOpen] = useState(false);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: DEFAULTS });
  const c = t.assets.columns;

  const onSubmit = async (v: Values) => {
    const tag = v.tag.toUpperCase();
    if (assets.some((a) => a.tag.toUpperCase() === tag)) {
      form.setError("tag", { message: "tagDuplicate" });
      return;
    }
    try {
      await createAsset({
        ...v,
        tag,
        assignedUserId: v.assignedUserId === NO_USER ? null : v.assignedUserId,
      });
      toast.success(t.assets.success(tag), { description: t.createTicket.successHint });
      form.reset(DEFAULTS);
      setOpen(false);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t.lang.label === "Switch to Arabic"
            ? "تعذر حفظ الأصل."
            : "Could not save asset.",
      );
    }
  };

  const textField = (
    name: "tag" | "name" | "brand" | "model" | "serialNumber",
    label: string,
    ltr = false,
  ) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input
              {...field}
              dir={ltr ? "ltr" : undefined}
              className={ltr ? "font-mono text-sm" : undefined}
            />
          </FormControl>
          <TFormMessage />
        </FormItem>
      )}
    />
  );

  const selectField = (
    name: "categoryId" | "departmentId" | "locationId" | "assignedUserId" | "status",
    label: string,
    options: { value: string; label: string }[],
  ) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <Select value={field.value} onValueChange={field.onChange}>
            <FormControl>
              <SelectTrigger>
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
          <TFormMessage />
        </FormItem>
      )}
    />
  );

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) form.reset(DEFAULTS);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader className="text-start sm:text-start">
          <DialogTitle>{t.assets.addTitle}</DialogTitle>
          <DialogDescription>{t.assets.addDescription}</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              {textField("tag", c.tag, true)}
              {textField("name", c.name)}
              {selectField(
                "categoryId",
                c.category,
                ASSET_CATEGORIES.map((x) => ({ value: x.id, label: l(x.name) })),
              )}
              {selectField(
                "status",
                c.status,
                STATUSES.map((s) => ({ value: s, label: t.assetStatus[s] })),
              )}
              {textField("brand", c.brand)}
              {textField("model", c.model)}
              {textField("serialNumber", c.serial, true)}
              {selectField("assignedUserId", c.assignedUser, [
                { value: NO_USER, label: t.common.none },
                ...users.filter((u) => u.active).map((u) => ({ value: u.id, label: u.name })),
              ])}
              {selectField(
                "departmentId",
                c.department,
                DEPARTMENTS.map((x) => ({ value: x.id, label: l(x.name) })),
              )}
              {selectField(
                "locationId",
                c.location,
                LOCATIONS.map((x) => ({ value: x.id, label: l(x.name) })),
              )}
            </div>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                {t.common.cancel}
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {t.assets.save}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
