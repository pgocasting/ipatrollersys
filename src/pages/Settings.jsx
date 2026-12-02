import React, { useState } from "react";
import Layout from "../components/Layout";
import { useAuth } from "../contexts/AuthContext";
import { auth } from "../lib/firebase";
import {
  reauthenticateWithCredential,
  EmailAuthProvider,
  updatePassword,
} from "firebase/auth";
import { useFirebase } from "../hooks/useFirebase";
import { toast } from "sonner";
import { Separator } from "../components/ui/separator";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Card, CardContent, CardHeader } from "../components/ui/card";
import { PageHeader, PageBody, SectionTitle, ToneBadge } from "../components/app";
import { cn } from "@/lib/utils";

import {
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  User as UserIcon,
  Camera,
  Upload,
  Loader2,
  Check,
  Mail,
  AtSign,
  MapPin,
  Building2,
  BadgeCheck,
  Settings as SettingsIcon,
  ArrowLeft,
} from "lucide-react";

// Who can change their own password from Settings
const CAN_CHANGE_PASSWORD = ["ipatroller", "command-center"];


const ACCESS_LEVEL_LABELS = {
  admin: "Administrator",
  ipatroller: "I-Patroller",
  "command-center": "Command Center",
  incidents: "Incidents",
  "quarry-monitoring": "Quarry Monitoring",
  viewing: "View only",
};

// ─── Read-only account summary ───────────────────────────────────────────────
function AccountSummary() {
  const { user } = useFirebase();
  const { isAdmin, userAccessLevel, userProfileName, userUsername, userAvatar, userMunicipality, userDepartment } = useAuth();
  const roleLabel = isAdmin ? "Administrator" : (ACCESS_LEVEL_LABELS[userAccessLevel] || userAccessLevel || "User");
  const name = userProfileName || user?.displayName || "Your account";
  const rows = [
    { icon: Mail, label: "Email", value: user?.email },
    { icon: AtSign, label: "Username", value: userUsername && `@${userUsername}` },
    { icon: MapPin, label: "Municipality", value: userMunicipality },
    { icon: Building2, label: "Department", value: userDepartment },
  ].filter((r) => r.value);

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className="h-14 bg-gradient-to-r from-blue-600 to-indigo-600 md:h-16" />
      <CardContent className="-mt-8 space-y-4 p-4 sm:space-y-5 sm:p-5">
        <div className="flex items-end gap-3 space-y-0 md:block md:space-y-3">
          <div className="size-16 shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-slate-100 shadow-sm">
            {userAvatar ? (
              <img src={userAvatar} alt="" className="size-full object-cover" />
            ) : (
              <div className="flex size-full items-center justify-center text-xl font-bold text-primary">
                {(name[0] || "A").toUpperCase()}
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate text-[17px] font-semibold text-slate-900 md:text-base">{name}</p>
            <ToneBadge tone={isAdmin ? "blue" : "slate"} icon={BadgeCheck} className="mt-1">
              {roleLabel}
            </ToneBadge>
          </div>
        </div>
        {rows.length > 0 && (
          <dl className="space-y-2.5 border-t pt-3.5 md:space-y-3 md:pt-4">
            {rows.map(({ icon: RowIcon, label, value }) => (
              <div key={label} className="flex items-start gap-3">
                <RowIcon className="mt-0.5 size-4 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="break-all text-[15px] font-medium text-slate-800 md:text-sm">{value}</dd>
                </div>
              </div>
            ))}
          </dl>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Small reusable sub-components ───────────────────────────────────────────

function SectionCard({ icon: Icon, tone = "blue", title, description, children }) {
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <CardHeader className="border-b px-4 py-4 sm:px-5 [.border-b]:pb-4">
        <SectionTitle icon={Icon} tone={tone} title={title} description={description} />
      </CardHeader>
      <CardContent className="p-4 sm:p-5">{children}</CardContent>
    </Card>
  );
}

function PasswordInput({ id, label, value, onChange, placeholder }) {
  const [show, setShow] = useState(false);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-[13px] font-medium text-slate-600 md:text-xs">{label}</Label>
      <div className="relative">
        <Input
          id={id}
          type={show ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="h-11 pr-11 md:h-10 md:pr-10"
          autoComplete="off"
        />
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="absolute right-0.5 top-1/2 size-10 -translate-y-1/2 text-slate-400 hover:text-slate-700 sm:right-1 sm:size-8"
          onClick={() => setShow(s => !s)}
          tabIndex={-1}
          aria-label={show ? "Hide password" : "Show password"}
        >
          {show ? <EyeOff /> : <Eye />}
        </Button>
      </div>
    </div>
  );
}

// ─── Change Password Form (Admin Only) ───────────────────────────────────────

function ChangePasswordForm() {
  const { user } = useFirebase();
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [loading, setLoading] = useState(false);

  const strength = (() => {
    if (!newPw) return 0;
    let s = 0;
    if (newPw.length >= 8) s++;
    if (/[A-Z]/.test(newPw)) s++;
    if (/[0-9]/.test(newPw)) s++;
    if (/[^A-Za-z0-9]/.test(newPw)) s++;
    return s;
  })();

  const strengthLabel = ["", "Weak", "Fair", "Good", "Strong"][strength];
  const strengthBar = ["", "bg-rose-500", "bg-amber-500", "bg-blue-500", "bg-emerald-500"][strength];
  const strengthText = ["", "text-rose-600", "text-amber-600", "text-blue-600", "text-emerald-600"][strength];

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!currentPw || !newPw || !confirmPw) {
      toast.error("Please fill in all fields.");
      return;
    }
    if (newPw !== confirmPw) {
      toast.error("New passwords do not match.");
      return;
    }
    if (newPw.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }
    if (newPw === currentPw) {
      toast.error("New password must be different from current password.");
      return;
    }

    setLoading(true);
    try {
      const credential = EmailAuthProvider.credential(user.email, currentPw);
      await reauthenticateWithCredential(auth.currentUser, credential);
      await updatePassword(auth.currentUser, newPw);
      toast.success("Password changed successfully!");
      setCurrentPw("");
      setNewPw("");
      setConfirmPw("");
    } catch (err) {
      if (err.code === "auth/wrong-password" || err.code === "auth/invalid-credential") {
        toast.error("Current password is incorrect.");
      } else if (err.code === "auth/weak-password") {
        toast.error("Password is too weak.");
      } else if (err.code === "auth/requires-recent-login") {
        toast.error("Session expired. Please log out and log back in before changing your password.");
      } else {
        toast.error("Failed to change password. Please try again.");
        console.error(err);
      }
    } finally {
      setLoading(false);
    }
  };


  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <PasswordInput
        id="current-pw"
        label="Current password"
        value={currentPw}
        onChange={e => setCurrentPw(e.target.value)}
        placeholder="Enter your current password"
      />
      <PasswordInput
        id="new-pw"
        label="New password"
        value={newPw}
        onChange={e => setNewPw(e.target.value)}
        placeholder="At least 8 characters"
      />

      {/* Strength meter */}
      {newPw && (
        <div className="-mt-1.5 flex items-center gap-2.5">
          <div className="flex flex-1 gap-1">
            {[1, 2, 3, 4].map(i => (
              <div
                key={i}
                className={cn(
                  "h-1.5 flex-1 rounded-full transition-colors duration-300",
                  i <= strength ? strengthBar : "bg-slate-200"
                )}
              />
            ))}
          </div>
          <span className={cn("min-w-[44px] text-right text-xs font-semibold", strengthText)}>
            {strengthLabel}
          </span>
        </div>
      )}

      <PasswordInput
        id="confirm-pw"
        label="Confirm new password"
        value={confirmPw}
        onChange={e => setConfirmPw(e.target.value)}
        placeholder="Re-enter new password"
      />

      {confirmPw && newPw !== confirmPw && (
        <p className="-mt-2 text-xs font-medium text-rose-600">Passwords do not match</p>
      )}

      <Button type="submit" disabled={loading} className="mt-1 h-11 w-full text-[15px] md:h-9 md:w-auto md:self-start md:text-sm">
        {loading ? (
          <>
            <Loader2 className="animate-spin" /> Updating…
          </>
        ) : (
          <>
            <ShieldCheck />
            Update password
          </>
        )}
      </Button>
    </form>
  );
}

// ─── Profile Customization ───────────────────────────────────────────────────
// allowPhoto: false = display name only (simple settings for Command Center users)
function ProfileCustomization({ allowPhoto = true }) {
  const { updateOwnAvatar, updateOwnProfile } = useFirebase();
  const { userAvatar, userProfileName } = useAuth();
  const [updating, setUpdating] = useState(false);
  const [profileName, setProfileName] = useState(userProfileName || "");
  const fileInputRef = React.useRef(null);

  // Update local state when context changes
  React.useEffect(() => {
    setProfileName(userProfileName || "");
  }, [userProfileName]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (!profileName) {
      toast.error("Profile name is required.");
      return;
    }
    setUpdating(true);
    const res = await updateOwnProfile({ profileName });
    if (res.success) {
      toast.success("Profile name updated!");
    } else {
      toast.error(res.error || "Failed to update profile name");
    }
    setUpdating(false);
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      toast.error("File is too large. Max 2MB.");
      return;
    }

    const reader = new FileReader();
    reader.onloadstart = () => setUpdating(true);
    reader.onload = async (event) => {
      const base64 = event.target.result;
      const res = await updateOwnAvatar(base64);
      if (res.success) {
        toast.success("Profile photo uploaded!");
      } else {
        toast.error("Failed to save photo.");
      }
      setUpdating(false);
    };
    reader.readAsDataURL(file);
  };


  return (
    <div className="flex flex-col gap-5">
      {allowPhoto && (<>
      <div>
        <div className="flex items-center gap-4 sm:gap-5">
          <div className="relative size-20 shrink-0 sm:size-[90px] overflow-hidden rounded-2xl border-4 border-white bg-slate-100 shadow-md ring-1 ring-slate-200">
            {userAvatar ? (
              <img src={userAvatar} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <div className="flex size-full items-center justify-center text-4xl font-bold text-primary">{(profileName?.[0] || 'A')}</div>
            )}
            <Button
              type="button"
              size="icon-sm"
              className="absolute bottom-0 right-0 size-8 rounded-none rounded-tl-lg shadow-sm sm:size-7"
              onClick={() => fileInputRef.current?.click()}
              title="Change Photo"
              aria-label="Change photo"
            >
              <Camera className="size-3.5" />
            </Button>
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <h3 className="truncate text-base font-semibold text-slate-900">{profileName || "Your name"}</h3>
            <p className="text-xs text-muted-foreground">JPG, PNG or GIF · max 2 MB</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-1 h-9 self-start md:h-8"
              onClick={() => fileInputRef.current?.click()}
              disabled={updating}
            >
              {updating ? <Loader2 className="animate-spin" /> : <Upload />}
              {updating ? 'Uploading…' : 'Change photo'}
            </Button>
          </div>
        </div>

        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          style={{ display: 'none' }}
          accept="image/*"
        />
      </div>

      <Separator />
      </>)}

      <form onSubmit={handleUpdateProfile} className="flex flex-col gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="profile-name" className="text-[13px] font-medium text-slate-600 md:text-xs">Display name</Label>
          <Input
            id="profile-name"
            type="text"
            value={profileName}
            onChange={e => setProfileName(e.target.value)}
            className="h-11 md:h-10"
            placeholder="Your profile display name"
          />
        </div>
        <Button type="submit" disabled={updating} className="h-11 w-full text-[15px] md:h-9 md:w-auto md:self-start md:text-sm">
          {updating ? <Loader2 className="animate-spin" /> : <Check />}
          {updating ? 'Saving…' : 'Save name'}
        </Button>
      </form>
    </div>
  );
}

// ─── Main Settings Page ───────────────────────────────────────────────────────

export default function Settings({ onLogout, onNavigate, currentPage }) {
  const { isAdmin, userAccessLevel } = useAuth();
  const isCommandCenterUser = !isAdmin && userAccessLevel === 'command-center';
  const canChangePassword = isAdmin || CAN_CHANGE_PASSWORD.includes(userAccessLevel);

  return (
    <Layout onLogout={onLogout} onNavigate={onNavigate} currentPage={currentPage}>
      <div className="flex h-full flex-col overflow-hidden">
        {/* Header */}
        <PageHeader
          icon={SettingsIcon}
          title={isCommandCenterUser ? "My account" : "Settings"}
          description={isCommandCenterUser
            ? "Your display name and password."
            : "Manage your preferences and account security."}
          actions={isCommandCenterUser && onNavigate ? (
            <Button variant="outline" className="h-11 w-full md:h-9 md:w-auto" onClick={() => onNavigate('commandcenter')}>
              <ArrowLeft />
              Back to Command Center
            </Button>
          ) : null}
        />

        {/* Body */}
        <PageBody className="py-4 md:py-6">
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-4 sm:gap-6 lg:grid-cols-[320px_1fr]">
            {/* ── Account summary ─────────────────────── */}
            <div className="lg:sticky lg:top-0">
              <AccountSummary />
            </div>

            <div className="space-y-4 sm:space-y-6">
              {/* ── Profile ─────────────────────── */}
              <p className="-mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-slate-500 md:hidden">Account</p>
              <SectionCard
                icon={UserIcon}
                tone="emerald"
                title={isCommandCenterUser ? "Display name" : "Profile"}
                description={isCommandCenterUser ? "The name shown across the system." : "Your photo and the name shown across the system."}
              >
                <ProfileCustomization allowPhoto={!isCommandCenterUser} />
              </SectionCard>

              {/* ── Change Password (admin, ipatroller and command-center) ───────────────────── */}
              {canChangePassword && (
                <p className="-mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-slate-500 md:hidden">Security</p>
              )}
              {canChangePassword && (
                <SectionCard
                  icon={Lock}
                  tone="blue"
                  title="Password"
                  description="You'll need your current password to set a new one."
                >
                  <ChangePasswordForm />
                </SectionCard>
              )}
            </div>
          </div>
        </PageBody>
      </div>
    </Layout>
  );
}
