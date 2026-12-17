import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DialogFooter } from "@/components/ui/dialog";
import * as userService from "@/services/userService";

/**
 * Change-password form, for use inside a Dialog. Shared by the student
 * Profile page and the admin Profile page.
 */
export function ChangePasswordForm({ onClose }: { onClose: () => void }) {
  const [currentPwd, setCurrentPwd] = useState("");
  const [pwd, setPwd] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const canSubmit = !busy && currentPwd && pwd.length >= 6 && pwd === confirm;
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-xs">Current Password</Label>
        <Input type="password" value={currentPwd} onChange={(e) => setCurrentPwd(e.target.value)} />
      </div>
      <div>
        <Label className="text-xs">New Password</Label>
        <Input type="password" value={pwd} onChange={(e) => setPwd(e.target.value)} />
      </div>
      <div>
        <Label className="text-xs">Confirm Password</Label>
        <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          disabled={!canSubmit}
          onClick={async () => {
            setBusy(true);
            try {
              await userService.updateMe({ password: pwd, currentPassword: currentPwd });
              toast.success("Password updated");
              onClose();
            } catch (err: any) {
              toast.error(err?.response?.data?.message ?? "Could not update password");
            } finally {
              setBusy(false);
            }
          }}
        >
          Update Password
        </Button>
      </DialogFooter>
    </div>
  );
}
