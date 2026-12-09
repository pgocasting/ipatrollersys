import React, { useEffect, useState, useRef } from "react";
import Layout from "../components/Layout";
import { usersLog, createSectionGroup, CONSOLE_GROUPS } from '../utils/consoleGrouping';
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "../components/ui/dialog";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../components/ui/dropdown-menu";
import { PageHeader, PageBody, StatCard, ToneBadge, SearchInput, Toolbar, EmptyState } from "../components/app";
import { tone } from "../components/app/tones";
import { cn } from "@/lib/utils";
import { useFirebase } from "../hooks/useFirebase";
import { doc, getDoc, collection, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { toast } from "sonner";
import { AlertTriangle, Loader2, User, UserPlus, Users as UsersIcon, Shield, Search, Mail, Phone, Building2, MapPin, Edit2, Trash2, Activity, Zap, WifiOff, ChevronDown, ChevronRight, Download, Image as ImageIcon, KeyRound, Filter, FileChartColumn, CheckCircle2, Clock, MoreHorizontal } from "lucide-react";
import { logUserManagementAction, logAdminAccess } from '../utils/adminLogger';
import { useAuth } from '../contexts/AuthContext';
import * as htmlToImage from 'html-to-image';
import { getExtraPageOptions, extraPagesForLevel, normalizeExtraPages } from '../utils/pageAccess';

// ─── Presentation helpers (UI only) ───────────────────────────────────────────
const ACCESS_LEVEL_TONES = {
  'command-center': 'blue',
  'ipatroller': 'indigo',
  'quarry-monitoring': 'amber',
  'incidents': 'rose',
  'viewing': 'violet',
};

const requiredMark = <span className="text-rose-500">*</span>;

function FormSection({ icon: Icon, title, children }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 border-b pb-2">
        <Icon className="size-4 text-primary" />
        <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
      </div>
      {children}
    </div>
  );
}

// "Extra page access": pages a user can open on top of their access level
function ExtraPagesField({ id, accessLevel, value = [], onChange }) {
  const options = getExtraPageOptions(accessLevel);
  if (!options.length) return null;
  const toggle = (page) =>
    onChange(value.includes(page) ? value.filter((p) => p !== page) : [...value, page]);
  return (
    <fieldset className="space-y-1.5">
      <legend className="flex items-center gap-1.5 text-sm font-medium text-slate-800">
        Extra page access (view only) <span className="text-xs font-normal text-muted-foreground">(Optional)</span>
      </legend>
      <div className="flex flex-wrap gap-2 pt-1.5">
        {options.map((opt) => {
          const checked = value.includes(opt.value);
          return (
            <label
              key={opt.value}
              htmlFor={`${id}-${opt.value}`}
              className={cn(
                "inline-flex min-h-10 cursor-pointer select-none items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-ring/20",
                checked
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              )}
            >
              <input
                id={`${id}-${opt.value}`}
                type="checkbox"
                className="size-4 accent-[var(--primary)]"
                checked={checked}
                onChange={() => toggle(opt.value)}
              />
              {opt.label}
            </label>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">View only: these pages appear in the user's menu, but only admins can add, edit or delete there.</p>
    </fieldset>
  );
}

function PresenceBreakdown({ list, getCount }) {
  return (
    <div className="grid w-full grid-cols-1 gap-x-6 gap-y-1 text-xs sm:grid-cols-3">
      {[
        ["command-center", "Command Center"],
        ["ipatroller", "IPatroller"],
        ["viewing", "Viewing"],
      ].map(([key, label]) => (
        <div key={key} className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">{label}</span>
          <span className="font-semibold tabular-nums text-slate-800">{getCount(list, key)}</span>
        </div>
      ))}
    </div>
  );
}


export default function Users({ onLogout, onNavigate, currentPage }) {
  const { user, getUsers, createUserByAdmin, updateUser, deleteUser } = useFirebase();
  const { isAdmin, userAccessLevel, userFirstName, userLastName, userUsername, userMunicipality, userDepartment } = useAuth();
  
  // Allow both admin and ipatroller users to access this page
  const canAccessUsers = isAdmin || userAccessLevel === 'ipatroller';
  const [tableLoading, setTableLoading] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [updateLoading, setUpdateLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [users, setUsers] = useState([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userToDelete, setUserToDelete] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterAccessLevel, setFilterAccessLevel] = useState("all");
  const [presenceMap, setPresenceMap] = useState({});
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [expandedAccessLevels, setExpandedAccessLevels] = useState({});
  const [isExporting, setIsExporting] = useState(false);
  const [showCommandCenterSummary, setShowCommandCenterSummary] = useState(false);
  const commandCenterSummaryRef = useRef(null);

  const toggleAccessLevel = (accessLevel) => {
    setExpandedAccessLevels((prev) => ({
      ...prev,
      [accessLevel]: !prev[accessLevel],
    }));
  };

  // Get Command Center users summary by status
  const getCommandCenterSummary = () => {
    const commandCenterUsers = users.filter(u => u.accessLevel === 'command-center');
    
    const active = [];
    const idle = [];
    const offline = [];
    
    commandCenterUsers.forEach(user => {
      const presence = presenceMap[user.email];
      const status = presence?.status || 'offline';
      const municipality = user.municipality || 'N/A';
      const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.username || user.email;
      
      const userInfo = { fullName, municipality };
      
      if (status === 'online') {
        active.push(userInfo);
      } else if (status === 'idle') {
        // Calculate idle duration
        const lastActive = presence?.lastActive;
        let idleDuration = '';
        
        if (lastActive) {
          const lastActiveTime = lastActive.toDate ? lastActive.toDate() : new Date(lastActive);
          const now = Date.now();
          const diffMs = now - lastActiveTime.getTime();
          const diffMins = Math.floor(diffMs / 60000);
          const diffHours = Math.floor(diffMins / 60);
          
          if (diffHours > 0) {
            const remainingMins = diffMins % 60;
            idleDuration = remainingMins > 0 
              ? `${diffHours}h ${remainingMins}m`
              : `${diffHours}h`;
          } else {
            idleDuration = `${diffMins}m`;
          }
        } else {
          idleDuration = 'Unknown';
        }
        
        idle.push({ ...userInfo, idleDuration });
      } else {
        offline.push(userInfo);
      }
    });
    
    return { active, idle, offline, total: commandCenterUsers.length };
  };

  // Export Command Center summary as PNG/JPEG
  const exportCommandCenterSummary = async (format = 'png') => {
    if (!commandCenterSummaryRef.current) return;
    
    setIsExporting(true);
    try {
      const dataUrl = format === 'png' 
        ? await htmlToImage.toPng(commandCenterSummaryRef.current, { quality: 1.0, pixelRatio: 2 })
        : await htmlToImage.toJpeg(commandCenterSummaryRef.current, { quality: 0.95, pixelRatio: 2 });
      
      const link = document.createElement('a');
      link.download = `command-center-summary-${new Date().toISOString().split('T')[0]}.${format}`;
      link.href = dataUrl;
      link.click();
      
      toast.success(`Command Center summary exported as ${format.toUpperCase()}`);
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Failed to export summary');
    } finally {
      setIsExporting(false);
    }
  };

  // Heartbeat for calculating live idle times
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!canAccessUsers) return;
    const presenceRef = collection(db, 'userPresence');
    const unsubscribe = onSnapshot(presenceRef, (snapshot) => {
      const pMap = {};
      snapshot.docs.forEach(doc => {
        pMap[doc.id] = doc.data();
      });
      setPresenceMap(pMap);
    }, (error) => {
      console.error("Error fetching presence data:", error);
    });

    return () => unsubscribe();
  }, [canAccessUsers]);

  const municipalities = [
    "Abucay",
    "Bagac",
    "Balanga City",
    "Dinalupihan",
    "Hermosa",
    "Limay",
    "Mariveles",
    "Morong",
    "Orani",
    "Orion",
    "Pilar",
    "Samal",
    "Not Municipality",
  ];

  const viewingPageOptions = [
    { value: "dashboard", label: "Dashboard" },
    { value: "ipatroller", label: "I-Patroller" },
    { value: "commandcenter", label: "Command Center" },
    { value: "incidents", label: "Incidents" },
  ];

  const [newUser, setNewUser] = useState({
    email: "",
    username: "",
    password: "",
    confirmPassword: "",
    firstName: "",
    lastName: "",
    municipality: "",
    viewingPage: "",
    extraPages: [],
    phoneNumber: "",
    role: "User",
    accessLevel: "command-center",
    department: "",
  });

  const [editUser, setEditUser] = useState({
    firstName: "",
    lastName: "",
    username: "",
    municipality: "",
    viewingPage: "",
    extraPages: [],
    phoneNumber: "",
    accessLevel: "command-center",
    department: "",
  });

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      if (!canAccessUsers) return;
      setTableLoading(true);
      const result = await getUsers();
      if (isMounted) {
        if (result.success) {
          setUsers(result.data || []);
        } else {
          toast.error("Failed to load users");
        }
        setTableLoading(false);
      }
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [canAccessUsers, getUsers]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewUser((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!canAccessUsers) return;
    
    // Validate form
    if (!newUser.municipality && newUser.accessLevel !== "ipatroller" && newUser.accessLevel !== "quarry-monitoring" && newUser.accessLevel !== "incidents" && newUser.accessLevel !== "viewing") {
      toast.error("Please select a municipality or 'Not Municipality'");
      return;
    }
    if (newUser.accessLevel === "viewing" && !newUser.viewingPage) {
      toast.error("Please select a page for Viewing access");
      return;
    }
    if (!newUser.firstName || !newUser.lastName) {
      toast.error("Please enter first and last name");
      return;
    }
    if (!newUser.email) {
      toast.error("Please enter email");
      return;
    }
    if (!newUser.password) {
      toast.error("Please enter password");
      return;
    }
    if (newUser.password !== newUser.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setCreateLoading(true);
    try {
      const response = await createUserByAdmin(newUser.email, newUser.password, {
        username: newUser.username || newUser.email.split('@')[0],
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        municipality: newUser.accessLevel === "viewing" ? "" : newUser.municipality,
        viewingPage: newUser.accessLevel === "viewing" ? newUser.viewingPage : "",
        extraPages: extraPagesForLevel(newUser.extraPages, newUser.accessLevel),
        phoneNumber: newUser.phoneNumber,
        role: "User",
        accessLevel: newUser.accessLevel,
        department: newUser.department,
      });

      if (!response.success) {
        throw new Error(response.error || "Failed to create user");
      }

      // Log user creation for administrators
      if (isAdmin || userAccessLevel === 'admin') {
        const adminUserInfo = {
          email: user?.email || '',
          firstName: userFirstName,
          lastName: userLastName,
          username: userUsername,
          accessLevel: userAccessLevel,
          municipality: userMunicipality,
          department: userDepartment,
          isAdmin: isAdmin
        };
        
        const targetUser = {
          email: newUser.email,
          username: newUser.username || newUser.email.split('@')[0],
          accessLevel: newUser.accessLevel,
          municipality: newUser.municipality
        };
        
        await logUserManagementAction('CREATE_USER', adminUserInfo, targetUser);
      }

      toast.success("User created successfully");
      
      // Close dialog and reset form
      setIsDialogOpen(false);
      setNewUser({
        email: "",
        username: "",
        password: "",
        confirmPassword: "",
        firstName: "",
        lastName: "",
        municipality: "",
        viewingPage: "",
        extraPages: [],
        phoneNumber: "",
        role: "User",
        accessLevel: "command-center",
        department: "",
      });
      
      // Refresh user list
      const result = await getUsers();
      if (result.success) {
        setUsers(result.data || []);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCreateLoading(false);
    }
  };

  const handleEditUser = (user) => {
    setSelectedUser(user);
    setEditUser({
      firstName: user.firstName || "",
      lastName: user.lastName || "",
      username: user.username || "",
      municipality: user.municipality || "",
      viewingPage: user.viewingPage || "",
      extraPages: normalizeExtraPages(user.extraPages),
      phoneNumber: user.phoneNumber || "",
      accessLevel: user.accessLevel || "command-center",
      department: user.department || "",
    });
    setIsEditDialogOpen(true);
  };

  const handleEditInputChange = (e) => {
    const { name, value } = e.target;
    setEditUser((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    if (!canAccessUsers || !selectedUser) return;
    
    // Validate form
    if (!editUser.municipality && editUser.accessLevel !== "ipatroller" && editUser.accessLevel !== "quarry-monitoring" && editUser.accessLevel !== "incidents" && editUser.accessLevel !== "viewing") {
      toast.error("Please select a municipality or 'Not Municipality'");
      return;
    }
    if (editUser.accessLevel === "viewing" && !editUser.viewingPage) {
      toast.error("Please select a page for Viewing access");
      return;
    }
    if (!editUser.firstName || !editUser.lastName) {
      toast.error("Please enter first and last name");
      return;
    }
    if (!editUser.username) {
      toast.error("Please enter username");
      return;
    }

    setUpdateLoading(true);
    try {
      const response = await updateUser(selectedUser.id, {
        firstName: editUser.firstName,
        lastName: editUser.lastName,
        username: editUser.username,
        municipality: editUser.accessLevel === "viewing" ? "" : editUser.municipality,
        viewingPage: editUser.accessLevel === "viewing" ? editUser.viewingPage : "",
        extraPages: extraPagesForLevel(editUser.extraPages, editUser.accessLevel),
        phoneNumber: editUser.phoneNumber,
        accessLevel: editUser.accessLevel,
        department: editUser.department,
      });

      if (!response.success) {
        throw new Error(response.error || "Failed to update user");
      }

      // Log user update for administrators
      if (isAdmin || userAccessLevel === 'admin') {
        const adminUserInfo = {
          email: user?.email || '',
          firstName: userFirstName,
          lastName: userLastName,
          username: userUsername,
          accessLevel: userAccessLevel,
          municipality: userMunicipality,
          department: userDepartment,
          isAdmin: isAdmin
        };
        
        const targetUser = {
          email: selectedUser.email,
          username: editUser.username,
          accessLevel: editUser.accessLevel,
          municipality: editUser.municipality
        };
        
        await logUserManagementAction('UPDATE_USER', adminUserInfo, targetUser);
      }

      toast.success("User updated successfully");
      
      // Close dialog and reset form
      setIsEditDialogOpen(false);
      setSelectedUser(null);
      setEditUser({
        firstName: "",
        lastName: "",
        username: "",
        municipality: "",
        viewingPage: "",
        extraPages: [],
        phoneNumber: "",
        accessLevel: "command-center",
        department: "",
      });
      
      // Refresh user list
      const result = await getUsers();
      if (result.success) {
        setUsers(result.data || []);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUpdateLoading(false);
    }
  };

  const handleDeleteUser = (user) => {
    setUserToDelete(user);
    setIsDeleteDialogOpen(true);
  };

  const confirmDeleteUser = async () => {
    if (!canAccessUsers || !userToDelete) return;

    setDeleteLoading(true);
    try {
      const response = await deleteUser(userToDelete.id);

      if (!response.success) {
        throw new Error(response.error || "Failed to delete user");
      }

      // Log user deletion for administrators
      if (isAdmin || userAccessLevel === 'admin') {
        const adminUserInfo = {
          email: user?.email || '',
          firstName: userFirstName,
          lastName: userLastName,
          username: userUsername,
          accessLevel: userAccessLevel,
          municipality: userMunicipality,
          department: userDepartment,
          isAdmin: isAdmin
        };
        
        const targetUser = {
          email: userToDelete.email,
          username: userToDelete.username,
          accessLevel: userToDelete.accessLevel,
          municipality: userToDelete.municipality
        };
        
        await logUserManagementAction('DELETE_USER', adminUserInfo, targetUser);
      }

      toast.success("User deleted successfully");
      
      // Close dialog and reset state
      setIsDeleteDialogOpen(false);
      setUserToDelete(null);
      
      // Refresh user list
      const result = await getUsers();
      if (result.success) {
        setUsers(result.data || []);
      }
    } catch (err) {
      toast.error(err.message);
      setDeleteLoading(false);
    }
  };

  const activeUsersList = users.filter(
    (u) => u.role !== "Admin" && presenceMap[u.email]?.status === 'online' && 
    ['command-center', 'ipatroller', 'viewing'].includes(u.accessLevel)
  );
  const idleUsers = users.filter(
    (u) => u.role !== "Admin" && presenceMap[u.email]?.status === 'idle'
  ).length;
  const offlineUsersList = users.filter(
    (u) => u.role !== "Admin" && (!presenceMap[u.email] || presenceMap[u.email]?.status === 'offline') &&
    ['command-center', 'ipatroller', 'viewing'].includes(u.accessLevel)
  );

  const onlineUsers = activeUsersList.length;
  const offlineUsers = offlineUsersList.length;

  const getAccessLevelCount = (list, accessLevel) =>
    list.filter((u) => u.accessLevel === accessLevel).length;

  return (
    <Layout onLogout={onLogout} onNavigate={onNavigate} currentPage={currentPage}>
      <div className="flex h-full flex-col overflow-hidden">

        {!canAccessUsers ? (
          <div className="flex h-screen flex-col items-center justify-center">
            <EmptyState
              icon={Shield}
              title="Access Restricted"
              description="Admin or IPatroller access required."
            />
          </div>
        ) : (
          <>
            <PageHeader
              icon={UsersIcon}
              title="User Management"
              description="Manage system users and access levels securely."
              className="[&_h1+p]:hidden md:[&_h1+p]:block max-md:[&>div>div]:gap-0"
              actions={
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="hidden w-full sm:w-auto md:inline-flex">
                      <UserPlus />
                      New Identity
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-h-[90vh] gap-0 overflow-y-auto p-0 sm:max-w-[650px]">
                    <DialogHeader className="border-b p-4 pt-6 pr-12 sm:p-6">
                      <div className="flex items-center gap-3 sm:gap-4">
                        <div className="flex size-10 shrink-0 items-center sm:size-11 justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
                          <UserPlus className="size-5" />
                        </div>
                        <div className="text-left">
                          <DialogTitle className="text-lg">Create New Identity</DialogTitle>
                          <DialogDescription>
                            Register a new user and assign system access
                          </DialogDescription>
                        </div>
                      </div>
                    </DialogHeader>

                    <form onSubmit={handleCreateUser} className="space-y-5 p-4 sm:space-y-6 sm:p-6">
                      {/* Personal Information Section */}
                      <FormSection icon={User} title="Personal information">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div className="space-y-1.5">
                            <Label htmlFor="firstName">First Name {requiredMark}</Label>
                            <Input
                              id="firstName"
                              name="firstName"
                              placeholder="Juan"
                              value={newUser.firstName}
                              onChange={handleInputChange}
                              className="h-10"
                              autoComplete="given-name"
                              required
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label htmlFor="lastName">Last Name {requiredMark}</Label>
                            <Input
                              id="lastName"
                              name="lastName"
                              placeholder="Dela Cruz"
                              value={newUser.lastName}
                              onChange={handleInputChange}
                              className="h-10"
                              autoComplete="family-name"
                              required
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <Label htmlFor="email">
                            <Mail className="size-3.5 text-slate-400" />
                            Email Address {requiredMark}
                          </Label>
                          <Input
                            id="email"
                            name="email"
                            type="email"
                            placeholder="juan.delacruz@example.com"
                            value={newUser.email}
                            onChange={handleInputChange}
                            className="h-10"
                            autoComplete="email"
                            required
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label htmlFor="phoneNumber">
                            <Phone className="size-3.5 text-slate-400" />
                            Contact Number <span className="text-xs font-normal text-muted-foreground">(Optional)</span>
                          </Label>
                          <Input
                            id="phoneNumber"
                            name="phoneNumber"
                            type="tel"
                            autoComplete="tel"
                            placeholder="+63 9XX XXX XXXX"
                            value={newUser.phoneNumber}
                            onChange={(e) => {
                              let value = e.target.value.replace(/\D/g, "");
                              if (!value.startsWith("63") && value.length > 0) {
                                value = "63" + value;
                              }
                              if (value.length > 12) {
                                value = value.slice(0, 12);
                              }
                              if (value.length > 2) {
                                const rest = value.slice(2);
                                const parts = rest.match(/.{1,3}/g) || [];
                                value = "+" + value.slice(0, 2) + " " + parts.join(" ");
                              }
                              setNewUser((prev) => ({ ...prev, phoneNumber: value }));
                            }}
                            className="h-10"
                          />
                        </div>
                      </FormSection>

                      {/* Access & Location Section */}
                      <FormSection icon={Shield} title="Access & location">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div className="space-y-1.5">
                            <Label htmlFor="accessLevel">Access Level {requiredMark}</Label>
                            <Select value={newUser.accessLevel} onValueChange={(value) => setNewUser((prev) => ({ ...prev, accessLevel: value, department: "", viewingPage: value === "viewing" ? prev.viewingPage : "" }))}>
                              <SelectTrigger id="accessLevel" name="accessLevel" className="h-10 w-full bg-white">
                                <SelectValue placeholder="Select access level" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="command-center">Command Center</SelectItem>
                                <SelectItem value="ipatroller">IPatroller</SelectItem>
                                <SelectItem value="quarry-monitoring">Quarry Site Monitoring</SelectItem>
                                <SelectItem value="incidents">Incidents</SelectItem>
                                <SelectItem value="viewing">Viewing</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          {newUser.accessLevel === "viewing" && (
                            <div className="space-y-1.5">
                              <Label htmlFor="viewingPage">Allowed Page {requiredMark}</Label>
                              <Select value={newUser.viewingPage} onValueChange={(value) => setNewUser((prev) => ({ ...prev, viewingPage: value }))}>
                                <SelectTrigger id="viewingPage" name="viewingPage" className="h-10 w-full bg-white">
                                  <SelectValue placeholder="Select page" />
                                </SelectTrigger>
                                <SelectContent>
                                  {viewingPageOptions.map((opt) => (
                                    <SelectItem key={opt.value} value={opt.value}>
                                      {opt.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          )}

                          {newUser.accessLevel !== "ipatroller" && newUser.accessLevel !== "quarry-monitoring" && newUser.accessLevel !== "incidents" && newUser.accessLevel !== "viewing" && (
                            <div className="space-y-1.5">
                              <Label htmlFor="municipality">
                                <MapPin className="size-3.5 text-slate-400" />
                                Municipality {requiredMark}
                              </Label>
                              <Select value={newUser.municipality} onValueChange={(value) => setNewUser((prev) => ({ ...prev, municipality: value }))}>
                                <SelectTrigger id="municipality" name="municipality" className="h-10 w-full bg-white">
                                  <SelectValue placeholder="Select municipality" />
                                </SelectTrigger>
                                <SelectContent>
                                  {municipalities.map((m) => (
                                    <SelectItem key={m} value={m}>{m}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          )}
                        </div>
                        <ExtraPagesField
                          id="extraPages"
                          accessLevel={newUser.accessLevel}
                          value={newUser.extraPages}
                          onChange={(pages) => setNewUser((prev) => ({ ...prev, extraPages: pages }))}
                        />
                      </FormSection>

                      {/* Account Credentials Section */}
                      <FormSection icon={KeyRound} title="Account credentials">
                        <div className="space-y-1.5">
                          <Label htmlFor="username">Username {requiredMark}</Label>
                          <Input
                            id="username"
                            name="username"
                            placeholder="juandelacruz"
                            value={newUser.username}
                            onChange={handleInputChange}
                            className="h-10"
                            autoComplete="username"
                            required
                          />
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div className="space-y-1.5">
                            <Label htmlFor="password">Password {requiredMark}</Label>
                            <Input
                              id="password"
                              name="password"
                              type="password"
                              placeholder="••••••••"
                              value={newUser.password}
                              onChange={handleInputChange}
                              className="h-10"
                              autoComplete="new-password"
                              required
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label htmlFor="confirmPassword">Confirm Password {requiredMark}</Label>
                            <Input
                              id="confirmPassword"
                              name="confirmPassword"
                              type="password"
                              placeholder="••••••••"
                              value={newUser.confirmPassword}
                              onChange={handleInputChange}
                              className="h-10"
                              autoComplete="new-password"
                              required
                            />
                          </div>
                        </div>
                      </FormSection>

                      <DialogFooter className="gap-2 border-t pt-4">
                        <DialogClose asChild>
                          <Button type="button" variant="outline">
                            Cancel
                          </Button>
                        </DialogClose>
                        <Button type="submit" name="create-user" disabled={createLoading} className="h-11 text-[15px] sm:h-9 sm:text-sm">
                          {createLoading ? (
                            <>
                              <Loader2 className="animate-spin" />
                              Creating...
                            </>
                          ) : (
                            <>
                              <UserPlus />
                              Create User
                            </>
                          )}
                        </Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              }
            />

            {/* Edit User Dialog */}
            <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
              <DialogContent className="sm:max-w-[520px]">
                <DialogHeader>
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
                      <Edit2 className="size-4" />
                    </div>
                    <div className="text-left">
                      <DialogTitle className="text-lg">Edit User</DialogTitle>
                      <DialogDescription>
                        Update user credentials and structural information.
                      </DialogDescription>
                    </div>
                  </div>
                </DialogHeader>
                <form onSubmit={handleUpdateUser} className="space-y-4 py-2">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="editFirstName">First Name</Label>
                      <Input
                        id="editFirstName"
                        name="firstName"
                        placeholder="John"
                        value={editUser.firstName}
                        onChange={handleEditInputChange}
                        className="h-10"
                        autoComplete="given-name"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="editLastName">Last Name</Label>
                      <Input
                        id="editLastName"
                        name="lastName"
                        placeholder="Doe"
                        value={editUser.lastName}
                        onChange={handleEditInputChange}
                        className="h-10"
                        autoComplete="family-name"
                        required
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="editUsername">Username</Label>
                      <Input
                        id="editUsername"
                        name="username"
                        autoComplete="username"
                        placeholder="johndoe"
                        value={editUser.username}
                        onChange={handleEditInputChange}
                        className="h-10"
                        required
                      />
                    </div>
                    {editUser.accessLevel !== "ipatroller" && editUser.accessLevel !== "quarry-monitoring" && editUser.accessLevel !== "incidents" && editUser.accessLevel !== "viewing" && (
                      <div className="space-y-1.5">
                        <Label htmlFor="editMunicipality">Municipality</Label>
                        <Select value={editUser.municipality} onValueChange={(value) => setEditUser((prev) => ({ ...prev, municipality: value }))}>
                          <SelectTrigger id="editMunicipality" name="municipality" className="h-10 w-full bg-white">
                            <SelectValue placeholder="Select municipality" />
                          </SelectTrigger>
                          <SelectContent>
                            {municipalities.map((m) => (
                              <SelectItem key={m} value={m}>{m}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="editAccessLevel">Access Level</Label>
                      <Select value={editUser.accessLevel} onValueChange={(value) => setEditUser((prev) => ({ ...prev, accessLevel: value, department: "", viewingPage: value === "viewing" ? prev.viewingPage : "" }))}>
                        <SelectTrigger id="editAccessLevel" name="accessLevel" className="h-10 w-full bg-white">
                          <SelectValue placeholder="Select access level" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="command-center">Command Center</SelectItem>
                          <SelectItem value="ipatroller">IPatroller</SelectItem>
                          <SelectItem value="quarry-monitoring">Quarry Site Monitoring</SelectItem>
                          <SelectItem value="incidents">Incidents</SelectItem>
                          <SelectItem value="viewing">Viewing</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {editUser.accessLevel === "viewing" && (
                      <div className="space-y-1.5">
                        <Label htmlFor="editViewingPage">Allowed Page</Label>
                        <Select value={editUser.viewingPage} onValueChange={(value) => setEditUser((prev) => ({ ...prev, viewingPage: value }))}>
                          <SelectTrigger id="editViewingPage" name="viewingPage" className="h-10 w-full bg-white">
                            <SelectValue placeholder="Select page" />
                          </SelectTrigger>
                          <SelectContent>
                            {viewingPageOptions.map((opt) => (
                              <SelectItem key={opt.value} value={opt.value}>
                                {opt.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>
                  <ExtraPagesField
                    id="editExtraPages"
                    accessLevel={editUser.accessLevel}
                    value={editUser.extraPages}
                    onChange={(pages) => setEditUser((prev) => ({ ...prev, extraPages: pages }))}
                  />
                  <div className="space-y-1.5">
                    <Label htmlFor="editPhoneNumber">Contact Number <span className="text-xs font-normal text-muted-foreground">(Optional)</span></Label>
                    <Input
                      id="editPhoneNumber"
                      name="phoneNumber"
                      type="tel"
                      autoComplete="tel"
                      placeholder="+63 9XX XXX XXXX"
                      value={editUser.phoneNumber}
                      onChange={(e) => {
                        let value = e.target.value.replace(/\D/g, "");
                        if (!value.startsWith("63") && value.length > 0) {
                          value = "63" + value;
                        }
                        if (value.length > 12) {
                          value = value.slice(0, 12);
                        }
                        if (value.length > 2) {
                          const rest = value.slice(2);
                          const parts = rest.match(/.{1,3}/g) || [];
                          value = "+" + value.slice(0, 2) + " " + parts.join(" ");
                        }
                        setEditUser((prev) => ({ ...prev, phoneNumber: value }));
                      }}
                      className="h-10"
                    />
                    <p className="text-xs text-muted-foreground">Format: +63 XXX XXX XXXX</p>
                  </div>
                  <DialogFooter className="gap-2 pt-2">
                    <DialogClose asChild>
                      <Button type="button" variant="outline">Cancel</Button>
                    </DialogClose>
                    <Button type="submit" name="update-user" disabled={updateLoading} className="h-11 text-[15px] sm:h-9 sm:text-sm">
                      {updateLoading && <Loader2 className="animate-spin" />}
                      Save Changes
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>

            {/* Delete User Confirmation Dialog */}
            <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
              <DialogContent className="sm:max-w-[420px]">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-3 text-lg">
                    <div className="flex size-10 items-center justify-center rounded-full bg-rose-50 ring-1 ring-inset ring-rose-100">
                      <AlertTriangle className="size-5 text-rose-600" />
                    </div>
                    Terminate Identity
                  </DialogTitle>
                  <DialogDescription className="pt-2 text-left">
                    Are you sure you want to delete this user? This action strips all structural access and cannot be undone.
                  </DialogDescription>
                </DialogHeader>
                {userToDelete && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm">
                    <h4 className="font-semibold text-rose-800">Target user</h4>
                    <dl className="mt-2 space-y-1 text-rose-700">
                      <div className="flex gap-2">
                        <dt className="font-medium text-rose-600/80">Name:</dt>
                        <dd>{`${userToDelete.firstName || ""} ${userToDelete.lastName || ""}`.trim()}</dd>
                      </div>
                      <div className="flex gap-2">
                        <dt className="font-medium text-rose-600/80">Email:</dt>
                        <dd className="break-all">{userToDelete.email}</dd>
                      </div>
                      <div className="flex gap-2">
                        <dt className="font-medium text-rose-600/80">Username:</dt>
                        <dd>{userToDelete.username}</dd>
                      </div>
                    </dl>
                  </div>
                )}
                <DialogFooter className="gap-2">
                  <DialogClose asChild>
                    <Button type="button" variant="outline">Cancel</Button>
                  </DialogClose>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={confirmDeleteUser}
                    disabled={deleteLoading}
                  >
                    {deleteLoading && <Loader2 className="animate-spin" />}
                    Confirm Termination
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            {/* Scrollable Content */}
            <PageBody className="space-y-3 pt-0 md:space-y-6 md:pt-6">

              {/* Phone-only sticky search + role filter */}
              <div id="users-phone-filters" className="sticky top-0 z-20 -mx-4 flex items-center gap-2 border-b bg-canvas/95 px-4 pb-2.5 pt-3 backdrop-blur md:hidden">
                <SearchInput
                  value={searchQuery}
                  onChange={setSearchQuery}
                  placeholder="Search users…"
                  className="min-w-0 flex-1"
                />
                <Select value={filterAccessLevel} onValueChange={setFilterAccessLevel}>
                  <SelectTrigger id="users-phone-filter-access" aria-label="Access level" className="h-10 w-[8.5rem] shrink-0 bg-white">
                    <SelectValue placeholder="All roles" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All roles</SelectItem>
                    <SelectItem value="command-center">Command Center</SelectItem>
                    <SelectItem value="ipatroller">IPatroller</SelectItem>
                    <SelectItem value="quarry-monitoring">Quarry Site Monitoring</SelectItem>
                    <SelectItem value="incidents">Incidents</SelectItem>
                    <SelectItem value="viewing">Viewing</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Phone-only compact stats */}
              <div id="users-phone-stats" className="grid grid-cols-2 gap-2 md:hidden">
                {[
                  { label: "Total users", value: users.filter(u => u.role !== "Admin").length, cls: "text-blue-700", icon: UsersIcon },
                  { label: "Command Center", value: users.filter(u => u.accessLevel === "command-center").length, cls: "text-indigo-700", icon: Shield },
                  { label: "Active now", value: onlineUsers, cls: "text-emerald-700", icon: Activity },
                  { label: "Offline now", value: offlineUsers, cls: "text-rose-700", icon: WifiOff },
                ].map(({ label, value, cls, icon: TileIcon }) => (
                  <div key={label} className="flex items-center gap-2.5 rounded-xl border bg-white px-3 py-2.5 shadow-xs">
                    <TileIcon className={cn("size-4 shrink-0", cls)} />
                    <div className="min-w-0">
                      <p className={cn("text-lg font-bold leading-tight tabular-nums", cls)}>{value}</p>
                      <p className="truncate text-xs text-muted-foreground">{label}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Stats Cards */}
              <div className="hidden grid-cols-2 gap-3 sm:gap-4 md:grid lg:grid-cols-3">
                <StatCard
                  label="Total users"
                  value={users.filter(u => u.role !== "Admin").length}
                  icon={UsersIcon}
                  tone="blue"
                />
                <StatCard
                  label="Command Center"
                  value={users.filter(u => u.accessLevel === "command-center").length}
                  icon={Shield}
                  tone="indigo"
                />
                <StatCard
                  label="Other access"
                  value={users.filter(u => !['command-center', 'Admin'].includes(u.accessLevel) && u.role !== "Admin").length}
                  icon={User}
                  tone="violet"
                  className="col-span-2 sm:col-span-1"
                />
              </div>

              {/* Presence Stats Cards */}
              <div className="hidden grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 md:grid">
                <StatCard
                  label="Active now"
                  value={onlineUsers}
                  suffix=" profiles"
                  icon={Activity}
                  tone="emerald"
                  footer={<PresenceBreakdown list={activeUsersList} getCount={getAccessLevelCount} />}
                />
                <StatCard
                  label="Offline now"
                  value={offlineUsers}
                  suffix=" users"
                  icon={WifiOff}
                  tone="rose"
                  footer={<PresenceBreakdown list={offlineUsersList} getCount={getAccessLevelCount} />}
                />
              </div>

              {/* Search and Filter Section */}
              <Toolbar className="hidden md:flex">
                <SearchInput
                  value={searchQuery}
                  onChange={setSearchQuery}
                  placeholder="Search by name, email, or username..."
                  className="md:max-w-md"
                />
                <div className="flex items-center gap-2">
                  <Label htmlFor="filter-access" className="hidden shrink-0 text-xs text-muted-foreground sm:flex">
                    <Filter className="size-3.5" />
                    Access level
                  </Label>
                  <Select value={filterAccessLevel} onValueChange={setFilterAccessLevel}>
                    <SelectTrigger id="filter-access" className="h-10 w-full bg-white md:w-60">
                      <SelectValue placeholder="All Access Levels" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Global (All Clearances)</SelectItem>
                      <SelectItem value="command-center">Command Center</SelectItem>
                      <SelectItem value="ipatroller">IPatroller</SelectItem>
                      <SelectItem value="quarry-monitoring">Quarry Site Monitoring</SelectItem>
                      <SelectItem value="incidents">Incidents</SelectItem>
                      <SelectItem value="viewing">Viewing</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </Toolbar>

              {/* Grouped Users by Access Level */}
              {(() => {
                let nonAdminUsers = users.filter(u => u.role !== "Admin");

                // Apply search filter
                if (searchQuery.trim()) {
                  const query = searchQuery.toLowerCase();
                  nonAdminUsers = nonAdminUsers.filter(u =>
                    (u.firstName && u.firstName.toLowerCase().includes(query)) ||
                    (u.lastName && u.lastName.toLowerCase().includes(query)) ||
                    (u.email && u.email.toLowerCase().includes(query)) ||
                    (u.username && u.username.toLowerCase().includes(query))
                  );
                }

                // Apply access level filter
                if (filterAccessLevel !== "all") {
                  nonAdminUsers = nonAdminUsers.filter(u => u.accessLevel === filterAccessLevel);
                }
                const groupedUsers = nonAdminUsers.reduce((groups, user) => {
                  const accessLevel = user.accessLevel || 'other';
                  if (!groups[accessLevel]) {
                    groups[accessLevel] = [];
                  }
                  groups[accessLevel].push(user);
                  return groups;
                }, {});

                const accessLevelLabels = {
                  'command-center': 'Command Center',
                  'ipatroller': 'IPatroller',
                  'quarry-monitoring': 'Quarry Site Monitoring',
                  'incidents': 'Incidents',
                  'viewing': 'Viewing',
                };

                if (nonAdminUsers.length === 0) {
                  return (
                    <Card className="gap-0 py-0">
                      <EmptyState
                        icon={User}
                        title="No users found"
                        description={
                          searchQuery || filterAccessLevel !== "all"
                            ? "Try adjusting your search or filter criteria"
                            : "Create your first user to get started"
                        }
                      />
                    </Card>
                  );
                }

                return (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
                    {Object.keys(groupedUsers)
                      .filter(accessLevel => accessLevel !== 'action-center') // Filter out action-center
                      .map((accessLevel) => {
                      const usersInGroup = groupedUsers[accessLevel];
                      if (!usersInGroup || usersInGroup.length === 0) return null;

                      const isOpen = !!expandedAccessLevels[accessLevel];
                      const isCommandCenter = accessLevel === 'command-center';
                      const groupTone = tone(ACCESS_LEVEL_TONES[accessLevel] || 'slate');

                      return (
                        <Card
                          key={accessLevel}
                          className={cn("gap-0 overflow-hidden py-0", isOpen && "sm:col-span-2 lg:col-span-3")}
                        >
                          <CardHeader
                            className={cn(
                              "cursor-pointer select-none px-4 py-4 transition-colors hover:bg-slate-50/80 sm:px-5",
                              isOpen && "border-b [.border-b]:pb-4"
                            )}
                            onClick={(e) => {
                              // Don't toggle if clicking on export buttons
                              if (e.target.closest('.export-buttons')) return;
                              toggleAccessLevel(accessLevel);
                            }}
                          >
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex min-w-0 items-center gap-3">
                                <div className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset", groupTone.icon)}>
                                  <Shield className="size-5" />
                                </div>
                                <div className="min-w-0">
                                  <CardTitle className="truncate text-base">
                                    {accessLevelLabels[accessLevel] || accessLevel}
                                  </CardTitle>
                                  <CardDescription className="mt-0.5 text-xs">
                                    {usersInGroup.length} authenticated profile{usersInGroup.length !== 1 ? 's' : ''}
                                  </CardDescription>
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-2">
                                {isCommandCenter && (
                                  <div className="export-buttons flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                                    <Button
                                      size="icon-sm"
                                      variant="outline"
                                      className="size-9 sm:size-8"
                                      onClick={() => setShowCommandCenterSummary(true)}
                                      title="Generate Summary Report"
                                      aria-label="Generate summary report"
                                    >
                                      <FileChartColumn className="text-primary" />
                                    </Button>
                                  </div>
                                )}
                                <Badge variant="secondary" className="tabular-nums">
                                  {usersInGroup.length}
                                </Badge>
                                {isOpen ? (
                                  <ChevronDown className="size-4 text-slate-400" />
                                ) : (
                                  <ChevronRight className="size-4 text-slate-400" />
                                )}
                              </div>
                            </div>
                          </CardHeader>
                          {isOpen && (
                            <CardContent className="p-0">
                              {/* Phones: one card per user, same actions as the table */}
                              <ul className="divide-y md:hidden">
                                {usersInGroup.map((u) => {
                                  const status = presenceMap[u.email]?.status || 'offline';
                                  return (
                                    <li key={u.id} className="flex items-start gap-3 px-4 py-3.5">
                                      <div className="relative mt-0.5 shrink-0">
                                        <div className="flex size-11 items-center justify-center rounded-full bg-blue-50 text-[15px] font-semibold text-blue-700 ring-1 ring-inset ring-blue-100">
                                          {(u.firstName?.[0] || '') + (u.lastName?.[0] || '')}
                                        </div>
                                        <div className="absolute -bottom-0.5 -right-0.5 flex size-3.5 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-slate-200">
                                          <div
                                            className={cn("size-full rounded-full", status === 'online' ? "bg-emerald-500" : status === 'idle' ? "bg-amber-400" : "bg-rose-500")}
                                            title={status === 'online' ? "Online & Processing" : status === 'idle' ? "Logged In but Idle" : "Offline"}
                                          />
                                        </div>
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                          <p className="text-[15px] font-semibold leading-tight text-slate-900">
                                            {`${u.firstName || ""} ${u.lastName || ""}`.trim()}
                                          </p>
                                          {status === 'idle' && (
                                            <ToneBadge tone="amber" icon={Zap}>
                                              {(() => {
                                                const lastActive = presenceMap[u.email]?.lastActive;
                                                if (!lastActive) return 'Idle';
                                                const lastActiveTime = lastActive.toDate ? lastActive.toDate() : new Date(lastActive);
                                                const diffMins = Math.floor((currentTime - lastActiveTime.getTime()) / 60000);
                                                return diffMins > 0 ? `${diffMins}m Idle` : 'Idle';
                                              })()}
                                            </ToneBadge>
                                          )}
                                        </div>
                                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] text-muted-foreground">
                                          <span className="inline-flex items-center gap-1">
                                            <MapPin className="size-3.5 text-slate-400" />
                                            {u.municipality || 'Unspecified'}
                                          </span>
                                          {u.username && (
                                            <span className="inline-flex min-w-0 items-center gap-1 font-mono text-slate-600">
                                              <User className="size-3.5 shrink-0 text-slate-400" />
                                              <span className="truncate">{u.username}</span>
                                            </span>
                                          )}
                                        </div>
                                        <div className="mt-1 flex min-w-0 items-center gap-1.5 text-[13px] text-slate-600">
                                          <Mail className="size-3.5 shrink-0 text-slate-400" />
                                          <span className="truncate">{u.email}</span>
                                        </div>
                                        {u.phoneNumber && (
                                          <div className="mt-0.5 flex items-center gap-1.5 text-[13px] text-slate-600">
                                            <Phone className="size-3.5 shrink-0 text-slate-400" />
                                            <span className="tabular-nums">{u.phoneNumber}</span>
                                          </div>
                                        )}
                                        <div className="mt-2 flex flex-wrap gap-1.5">
                                          <ToneBadge tone="blue">{u.role}</ToneBadge>
                                          <ToneBadge tone="slate">
                                            {u.department === 'agriculture' ? 'Agriculture' : u.department === 'pg-enro' ? 'PG-ENRO' : u.department === 'pnp' ? 'PNP' : 'N/A'}
                                          </ToneBadge>
                                        </div>
                                      </div>
                                      <DropdownMenu modal={false}>
                                        <DropdownMenuTrigger asChild>
                                          <Button
                                            variant="ghost"
                                            size="icon"
                                            className="-mr-2 size-10 shrink-0 text-slate-500"
                                            aria-label={`Actions for ${`${u.firstName || ""} ${u.lastName || ""}`.trim() || 'user'}`}
                                          >
                                            <MoreHorizontal className="size-5" />
                                          </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="min-w-44">
                                          <DropdownMenuItem className="min-h-11 text-[15px]" onSelect={() => handleEditUser(u)}>
                                            <Edit2 />
                                            Modify
                                          </DropdownMenuItem>
                                          <DropdownMenuItem variant="destructive" className="min-h-11 text-[15px]" onSelect={() => handleDeleteUser(u)}>
                                            <Trash2 />
                                            Terminate
                                          </DropdownMenuItem>
                                        </DropdownMenuContent>
                                      </DropdownMenu>
                                    </li>
                                  );
                                })}
                              </ul>
                              <div className="hidden md:block">
                              <Table>
                                <TableHeader>
                                  <TableRow>
                                    <TableHead className="w-[260px] px-4">User</TableHead>
                                    <TableHead className="px-4">Username</TableHead>
                                    <TableHead className="min-w-[200px] px-4">Contact</TableHead>
                                    <TableHead className="px-4 text-center">Role</TableHead>
                                    <TableHead className="px-4 text-center">Department</TableHead>
                                    <TableHead className="px-4 text-right">Actions</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {usersInGroup.map((u, index) => (
                                    <TableRow
                                      key={u.id}
                                      className={index % 2 === 0 ? '' : 'bg-slate-50/40'}
                                    >
                                      <TableCell className="px-4 py-3">
                                        <div className="flex items-center gap-3">
                                          <div className="relative shrink-0">
                                            <div className="flex size-10 items-center justify-center rounded-full bg-blue-50 text-sm font-semibold text-blue-700 ring-1 ring-inset ring-blue-100">
                                              {(u.firstName?.[0] || '') + (u.lastName?.[0] || '')}
                                            </div>
                                            <div className="absolute -bottom-0.5 -right-0.5 flex size-3.5 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-slate-200">
                                              {(() => {
                                                const status = presenceMap[u.email]?.status || 'offline';
                                                if (status === 'online') return <div className="size-full rounded-full bg-emerald-500" title="Online & Processing" />;
                                                if (status === 'idle') return <div className="size-full rounded-full bg-amber-400" title="Logged In but Idle" />;
                                                return <div className="size-full rounded-full bg-rose-500" title="Offline" />;
                                              })()}
                                            </div>
                                          </div>
                                          <div className="flex min-w-0 flex-col">
                                            <div className="flex flex-wrap items-center gap-2">
                                              <p className="text-sm font-semibold leading-tight text-slate-900">
                                                {`${u.firstName || ""} ${u.lastName || ""}`.trim()}
                                              </p>
                                              {presenceMap[u.email]?.status === 'idle' && (
                                                <ToneBadge tone="amber" icon={Zap}>
                                                  {(() => {
                                                    const lastActive = presenceMap[u.email]?.lastActive;
                                                    if (!lastActive) return 'Idle';
                                                    const lastActiveTime = lastActive.toDate ? lastActive.toDate() : new Date(lastActive);
                                                    const diffMs = currentTime - lastActiveTime.getTime();
                                                    const diffMins = Math.floor(diffMs / 60000);
                                                    return diffMins > 0 ? `${diffMins}m Idle` : 'Idle';
                                                  })()}
                                                </ToneBadge>
                                              )}
                                            </div>
                                            <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                                              <MapPin className="size-3.5 text-slate-400" />
                                              <span>{u.municipality || 'Unspecified'}</span>
                                            </div>
                                          </div>
                                        </div>
                                      </TableCell>
                                      <TableCell className="px-4 py-3">
                                        <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-1 font-mono text-xs font-medium text-slate-700">
                                          <User className="size-3.5 text-slate-400" />
                                          {u.username}
                                        </span>
                                      </TableCell>
                                      <TableCell className="px-4 py-3">
                                        <div className="flex flex-col gap-1.5 text-sm">
                                          <div className="flex items-center gap-2 text-slate-700">
                                            <Mail className="size-3.5 shrink-0 text-slate-400" />
                                            <span className="max-w-[180px] truncate">{u.email}</span>
                                          </div>
                                          {u.phoneNumber && (
                                            <div className="flex items-center gap-2 text-slate-700">
                                              <Phone className="size-3.5 shrink-0 text-slate-400" />
                                              <span className="max-w-[180px] truncate tabular-nums">{u.phoneNumber}</span>
                                            </div>
                                          )}
                                        </div>
                                      </TableCell>
                                      <TableCell className="px-4 py-3 text-center">
                                        <ToneBadge tone="blue">
                                          {u.role}
                                        </ToneBadge>
                                      </TableCell>
                                      <TableCell className="px-4 py-3 text-center">
                                        <ToneBadge tone="slate">
                                          {u.department === 'agriculture' ? 'Agriculture' : u.department === 'pg-enro' ? 'PG-ENRO' : u.department === 'pnp' ? 'PNP' : 'N/A'}
                                        </ToneBadge>
                                      </TableCell>
                                      <TableCell className="px-4 py-3 text-right">
                                        <div className="flex justify-end gap-1.5">
                                          <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleEditUser(u)}
                                          >
                                            <Edit2 />
                                            <span className="hidden sm:inline">Modify</span>
                                          </Button>
                                          <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleDeleteUser(u)}
                                            className="text-rose-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                                          >
                                            <Trash2 />
                                            <span className="hidden sm:inline">Terminate</span>
                                          </Button>
                                        </div>
                                      </TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                              </div>
                            </CardContent>
                          )}
                        </Card>
                      );
                    })}
                  </div>
                );
              })()}
              {/* Room so the floating button never covers the last card */}
              <div className="h-14 md:hidden" aria-hidden="true" />
            </PageBody>

            {/* Phone-only floating "Add user" button (opens the same create dialog) */}
            <Button
              id="users-phone-add"
              onClick={() => setIsDialogOpen(true)}
              className="fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 h-12 rounded-full px-5 text-[15px] shadow-lg shadow-primary/30 md:hidden"
            >
              <UserPlus className="size-5" />
              Add user
            </Button>
          </>
        )}
      </div>

      {/* Command Center Summary Modal */}
      <Dialog open={showCommandCenterSummary} onOpenChange={setShowCommandCenterSummary}>
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle className="pr-8 text-lg sm:pr-0 sm:text-xl">Command Center Summary Report</DialogTitle>
            <DialogDescription>
              Status breakdown of all Command Center users by municipality
            </DialogDescription>
          </DialogHeader>

          <div ref={commandCenterSummaryRef} className="rounded-xl border bg-white p-4 sm:p-8">
            {/* Header */}
            <div className="mb-6 border-b-2 border-primary pb-4 text-center sm:mb-8">
              <h1 className="mb-1 text-xl font-bold sm:text-2xl text-slate-900">Command Center Summary</h1>
              <p className="text-sm font-medium text-slate-600">
                Generated on {new Date().toLocaleDateString('en-US', {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                  hour12: true
                })}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Provincial Government of Bataan
              </p>
            </div>

            {(() => {
              const summary = getCommandCenterSummary();

              return (
                <>
                  {/* Overview Stats */}
                  <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      { label: 'Total Users', value: summary.total, t: 'slate' },
                      { label: 'Active', value: summary.active.length, t: 'emerald' },
                      { label: 'Idle', value: summary.idle.length, t: 'amber' },
                      { label: 'Offline', value: summary.offline.length, t: 'rose' },
                    ].map((s) => (
                      <div key={s.label} className={cn("rounded-xl border p-4 text-center", tone(s.t).soft)}>
                        <p className="mb-1 text-xs font-medium">{s.label}</p>
                        <p className="text-3xl font-bold tabular-nums">{s.value}</p>
                      </div>
                    ))}
                  </div>

                  {/* Active Users */}
                  {summary.active.length > 0 && (
                    <div className="mb-6 overflow-hidden rounded-xl border border-emerald-200">
                      <div className="flex items-center gap-2 bg-emerald-50 px-4 py-2.5 text-emerald-800">
                        <CheckCircle2 className="size-4" />
                        <h3 className="text-sm font-semibold">
                          Active Users ({summary.active.length})
                        </h3>
                      </div>
                      <div className="grid grid-cols-1 gap-2 p-3 sm:grid-cols-2">
                        {summary.active.map((user, idx) => (
                          <div key={idx} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2">
                            <span className="text-sm font-semibold text-slate-900">{user.fullName}</span>
                            <span className="text-xs font-medium text-emerald-700">{user.municipality}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Idle Users */}
                  {summary.idle.length > 0 && (
                    <div className="mb-6 overflow-hidden rounded-xl border border-amber-200">
                      <div className="flex items-center gap-2 bg-amber-50 px-4 py-2.5 text-amber-800">
                        <Clock className="size-4" />
                        <h3 className="text-sm font-semibold">
                          Idle Users ({summary.idle.length})
                        </h3>
                      </div>
                      <div className="grid grid-cols-1 gap-2 p-3">
                        {summary.idle.map((user, idx) => (
                          <div key={idx} className="rounded-lg border px-4 py-3">
                            <div className="mb-1 flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-slate-900">{user.fullName}</span>
                              <span className="text-xs font-medium text-amber-700">{user.municipality}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-slate-500">Idle for:</span>
                              <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
                                {user.idleDuration}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Offline Users */}
                  {summary.offline.length > 0 && (
                    <div className="mb-6 overflow-hidden rounded-xl border border-rose-200">
                      <div className="flex items-center gap-2 bg-rose-50 px-4 py-2.5 text-rose-800">
                        <WifiOff className="size-4" />
                        <h3 className="text-sm font-semibold">
                          Offline Users ({summary.offline.length})
                        </h3>
                      </div>
                      <div className="grid grid-cols-1 gap-2 p-3 sm:grid-cols-2">
                        {summary.offline.map((user, idx) => (
                          <div key={idx} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2">
                            <span className="text-sm font-semibold text-slate-900">{user.fullName}</span>
                            <span className="text-xs font-medium text-rose-700">{user.municipality}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setShowCommandCenterSummary(false)}
            >
              Close
            </Button>
            <Button
              variant="outline"
              onClick={() => exportCommandCenterSummary('png')}
              disabled={isExporting}
            >
              {isExporting ? (
                <>
                  <Loader2 className="animate-spin" />
                  Exporting...
                </>
              ) : (
                <>
                  <ImageIcon />
                  Export as PNG
                </>
              )}
            </Button>
            <Button
              onClick={() => exportCommandCenterSummary('jpeg')}
              disabled={isExporting}
            >
              {isExporting ? (
                <>
                  <Loader2 className="animate-spin" />
                  Exporting...
                </>
              ) : (
                <>
                  <Download />
                  Export as JPEG
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
