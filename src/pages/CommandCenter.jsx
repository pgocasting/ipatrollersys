import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import Layout from "../components/Layout";
import { commandCenterLog, createSectionGroup, CONSOLE_GROUPS } from '../utils/consoleGrouping';
import { useFirebase } from "../hooks/useFirebase";
import { useFirestoreQuota } from "../hooks/useFirestoreQuota";
import { useAuth } from "../contexts/AuthContext";
import { doc, getDoc, setDoc, collection, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  Command,
  Terminal,
  Send,
  AlertTriangle,
  CheckCircle,
  Clock,
  Users,
  MapPin,
  Phone,
  MessageSquare,
  FileText,
  Activity,
  Zap,
  Shield,
  Radio,
  Upload,
  Download,
  Building2,
  MapPinIcon,
  BarChart3,
  FileSpreadsheet,
  Save,
  Plus,
  X,
  Database,
  Menu,
  ChevronDown,
  ChevronRight,
  Check,
  Edit,
  HelpCircle,
  Image,
  Eye,
  Copy,
  ChevronUp,
  ImagePlus,
  Lightbulb,
  Loader2,
  NotebookPen,
Trophy,
CalendarDays,
Wrench,
MoreHorizontal
} from "lucide-react";
import { toast } from "sonner";
import { useNotification, NotificationContainer } from '../components/ui/notification';
import * as XLSX from 'xlsx';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "../components/ui/dialog";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Label } from "../components/ui/label";
import { Separator } from "../components/ui/separator";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from "../components/ui/dropdown-menu";
import { Tabs, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { TableHeader, TableBody, TableRow, TableHead, TableCell } from "../components/ui/table";
import { PageHeader, PageBody, StatCard, Dot, ToneBadge, SearchInput, SectionTitle, EmptyState } from "../components/app";
import { cloudinaryUtils } from '../utils/cloudinary';
import { loadMunicipalityRanks, getMunicipalityRank, RANKING_MONTH_NAMES } from '../utils/topPerformersRanking';
import { cn } from '@/lib/utils';
import imageCompression from 'browser-image-compression';
import PhotoCarousel from '../components/PhotoCarousel';

// Shared class names for native form controls (kept native for speed / empty-value options)
const NATIVE_SELECT = "h-9 w-full rounded-lg border border-input bg-white px-3 text-sm text-slate-900 shadow-xs outline-none transition-[color,box-shadow,border-color] hover:border-slate-300 focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:opacity-50";
const CELL_INPUT = "h-8 w-full rounded-md border border-input bg-white px-2 text-sm text-slate-900 outline-none transition-[color,box-shadow,border-color] focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-70";
const CELL_NUMBER = CELL_INPUT + " text-center font-medium tabular-nums";
const CHECKBOX = "size-4 shrink-0 cursor-pointer rounded border-slate-300 accent-blue-600";

export default function CommandCenter({ onLogout, onNavigate, currentPage }) {
  const { user } = useFirebase();
  const { isAdmin, userMunicipality, userAccessLevel } = useAuth();
  const { notifications, showSuccess, showError, showInfo, showWarning, removeNotification } = useNotification();
  const { isBlocked, blockedUntil, timeLeft, executeWithQuotaCheck, resetQuotaBlock } = useFirestoreQuota();
  const isCommandUser = userAccessLevel === 'command-center' && !isAdmin;
  const isReadOnly = (userAccessLevel === 'ipatroller' || userAccessLevel === 'viewing') && !isAdmin;
  const isViewingUser = userAccessLevel === 'viewing' && !isAdmin;
  const isFilterReadOnly = userAccessLevel === 'ipatroller' && !isAdmin;

  // Access level check - only command-center users should access this page
  useEffect(() => {
    if (userAccessLevel && userAccessLevel !== 'command-center' && userAccessLevel !== 'ipatroller' && userAccessLevel !== 'viewing' && userAccessLevel !== 'admin') {
      console.warn('⚠️ Unauthorized access attempt to Command Center. Access level:', userAccessLevel);
      // Optionally redirect to dashboard or show error
    }
  }, [userAccessLevel]);

  // Municipality tabs state - moved here to be available for useEffect
  const [activeMunicipalityTab, setActiveMunicipalityTab] = useState("");

  useEffect(() => {
    if (userMunicipality) {
      console.log('🏢 Setting municipality from user:', userMunicipality);
      setActiveMunicipalityTab(userMunicipality);
      setSelectedReportMunicipality(userMunicipality);
    } else {
      console.log('⚠️ No userMunicipality available yet');
    }
  }, [userMunicipality]);

  // Show instructions panel for command-center users on first visit
  useEffect(() => {
    if (userAccessLevel === 'command-center' && !isAdmin) {
      const dismissed = localStorage.getItem('ccHelpDismissed') === '1';
      if (!dismissed) setShowCommandCenterHelp(true);
    } else {
      setShowCommandCenterHelp(false);
    }
  }, [userAccessLevel, isAdmin]);
  const {
    saveBarangays,
    getBarangays,
    saveConcernTypes,
    getConcernTypes,
    getWeeklyReport,
    saveWeeklyReportByMunicipality,
    getWeeklyReportsFromCollection,
    updateWeeklyReportInCollection,
    deleteWeeklyReportFromCollection,
    deleteAllWeeklyReports
  } = useFirebase();

  const [terminalInput, setTerminalInput] = useState("");
  const [terminalHistory, setTerminalHistory] = useState([
    { id: 1, command: "system.status", output: "All systems operational", type: "success", timestamp: new Date() },
    { id: 2, command: "patrol.active", output: "12 active patrols detected", type: "info", timestamp: new Date() },
    { id: 3, command: "incidents.pending", output: "3 incidents require attention", type: "warning", timestamp: new Date() }
  ]);
  const [activeUnits, setActiveUnits] = useState([
    { id: "UNIT-001", status: "active", location: "District 1 - Municipality A", lastUpdate: "2 min ago", officer: "Officer Smith" },
    { id: "UNIT-002", status: "active", location: "District 2 - Municipality B", lastUpdate: "5 min ago", officer: "Officer Johnson" },
    { id: "UNIT-003", status: "standby", location: "District 3 - Municipality C", lastUpdate: "10 min ago", officer: "Officer Brown" },
    { id: "UNIT-004", status: "active", location: "District 1 - Municipality D", lastUpdate: "1 min ago", officer: "Officer Davis" }
  ]);
  const [emergencyAlerts, setEmergencyAlerts] = useState([
    { id: 1, type: "high", message: "Suspicious activity reported in District 2", time: "5 min ago", status: "pending" },
    { id: 2, type: "medium", message: "Traffic incident on Main Street", time: "12 min ago", status: "handled" },
    { id: 3, type: "low", message: "Routine patrol check-in overdue", time: "15 min ago", status: "resolved" }
  ]);
  const [communications, setCommunications] = useState([
    { id: 1, from: "UNIT-001", to: "COMMAND", message: "Patrol complete in Sector A", time: "2 min ago", type: "radio" },
    { id: 2, from: "DISPATCH", to: "ALL UNITS", message: "Weather alert: Heavy rain expected", time: "8 min ago", type: "broadcast" },
    { id: 3, from: "UNIT-003", to: "COMMAND", message: "Requesting backup at location", time: "12 min ago", type: "emergency" }
  ]);

  // Barangay Import States
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [selectedMunicipality, setSelectedMunicipality] = useState("");
  const [barangayData, setBarangayData] = useState("");
  const [importedBarangays, setImportedBarangays] = useState([]);
  const [isImporting, setIsImporting] = useState(false);
  const [isLoadingBarangays, setIsLoadingBarangays] = useState(false);
  const [selectedBarangays, setSelectedBarangays] = useState([]);
  const [isEditingBarangays, setIsEditingBarangays] = useState(false);
  const [editingBarangay, setEditingBarangay] = useState(null);
  const [barangaySortBy, setBarangaySortBy] = useState('name'); // 'name', 'municipality', 'district', 'importedAt'
  const [barangaySortOrder, setBarangaySortOrder] = useState('asc'); // 'asc', 'desc'
  const [barangayFilterMunicipality, setBarangayFilterMunicipality] = useState(''); // Filter by municipality
  const [expandedMunicipalities, setExpandedMunicipalities] = useState(new Set()); // Track which municipalities are expanded
  const [expandedConcernTypeMunicipalities, setExpandedConcernTypeMunicipalities] = useState(new Set()); // Track which municipalities are expanded for concern types
  const [concernTypeFilterMunicipality, setConcernTypeFilterMunicipality] = useState(''); // Filter concern types by municipality
  const [concernTypeSearch, setConcernTypeSearch] = useState(''); // Search box in the Concern Types tab
  const [concernTypeSortBy, setConcernTypeSortBy] = useState('name'); // 'name', 'municipality', 'district', 'importedAt'
  const [concernTypeSortOrder, setConcernTypeSortOrder] = useState('asc'); // 'asc', 'desc'
  const [selectedConcernTypes, setSelectedConcernTypes] = useState([]); // Track selected concern types
  const [isEditingConcernTypes, setIsEditingConcernTypes] = useState(false);
  const [editingConcernType, setEditingConcernType] = useState(null);
  const [allMonthsData, setAllMonthsData] = useState({}); // Store data for all months from Excel
  const [isImportingAllMonths, setIsImportingAllMonths] = useState(false);
  const [importAllMonths, setImportAllMonths] = useState(false); // Checkbox state for import all months
  const [isSavingAllMonths, setIsSavingAllMonths] = useState(false);
  const [saveAllProgress, setSaveAllProgress] = useState({ current: 0, total: 0 });

  // Active Tab State
  const [activeTab, setActiveTab] = useState("weekly-report");
  const [showMenuDropdown, setShowMenuDropdown] = useState(false);
  const [showCommandCenterHelp, setShowCommandCenterHelp] = useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(true);
  const [isDuplicatingJan, setIsDuplicatingJan] = useState(false);
  const [showDuplicateJanModal, setShowDuplicateJanModal] = useState(false);
  const [duplicateFromYear, setDuplicateFromYear] = useState('2025');
  const [duplicateToYear, setDuplicateToYear] = useState('2026');
  const [duplicateFromMonth, setDuplicateFromMonth] = useState('January');
  const [duplicateToMonth, setDuplicateToMonth] = useState('January');

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showMenuDropdown) {
        const dropdown = document.getElementById('commandcenter-menu-dropdown');
        const button = document.getElementById('commandcenter-menu-button');
        if (dropdown && !dropdown.contains(event.target) && !button?.contains(event.target)) {
          setShowMenuDropdown(false);
        }
      }
    };



    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showMenuDropdown]);

  // Auto-select district and municipality for non-admin users when on concern types tab
  useEffect(() => {
    if (userMunicipality && activeTab === 'concern-types') {
      // Find the district that contains the user's municipality
      const userDistrict = Object.entries(municipalitiesByDistrict).find(([district, municipalities]) =>
        municipalities.includes(userMunicipality)
      );

      if (userDistrict) {
        setSelectedDistrict(userDistrict[0]); // Set the district
        setSelectedMunicipality(userMunicipality); // Set the municipality
      }
    }
  }, [userMunicipality, activeTab]);

  // Weekly Report State
  const [weeklyReports, setWeeklyReports] = useState([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedBarangay, setSelectedBarangay] = useState("");
  const [selectedConcernType, setSelectedConcernType] = useState("");
  const [actionTaken, setActionTaken] = useState("");
  const [remarks, setRemarks] = useState("");

  // Weekly Reports Collection State
  const [weeklyReportsCollection, setWeeklyReportsCollection] = useState([]);
  const [isLoadingCollection, setIsLoadingCollection] = useState(false);
  const [showCollectionView, setShowCollectionView] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(new Date().toLocaleDateString("en-US", { month: "long" }));
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());

  // Top Performers rank per municipality (same ranking as I-Patroller > Top performers)
  const [municipalityRanks, setMunicipalityRanks] = useState({});
  const [ranksLoading, setRanksLoading] = useState(false);
  const [rankRefreshKey, setRankRefreshKey] = useState(0);
  useEffect(() => {
    const monthIndex = RANKING_MONTH_NAMES.indexOf(selectedMonth);
    const yearNum = parseInt(selectedYear, 10);
    if (monthIndex < 0 || !yearNum) return;
    let cancelled = false;
    setRanksLoading(true);
    loadMunicipalityRanks(db, monthIndex, yearNum)
      .then((ranks) => { if (!cancelled) setMunicipalityRanks(ranks); })
      .catch((err) => {
        console.error('Failed to load Top Performers ranking:', err);
        if (!cancelled) setMunicipalityRanks({});
      })
      .finally(() => { if (!cancelled) setRanksLoading(false); });
    return () => { cancelled = true; };
  }, [selectedMonth, selectedYear, rankRefreshKey]);
  const [selectedBarangayFilter, setSelectedBarangayFilter] = useState("");
  const [selectedReportMunicipality, setSelectedReportMunicipality] = useState("");
  const [importedConcernTypes, setImportedConcernTypes] = useState([]);
  const [concernTypeData, setConcernTypeData] = useState("");
  const [isLoadingConcernTypes, setIsLoadingConcernTypes] = useState(false);
  const [isLoadingWeeklyReports, setIsLoadingWeeklyReports] = useState(false);

  // Weekly Report Data - Individual date entries
  const [weeklyReportData, setWeeklyReportData] = useState({});
  const weeklyReportDataRef = useRef({}); // Ref to always have latest state
  const [dataVersion, setDataVersion] = useState(0); // Force re-render trigger
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false); // Track if user is editing
  const [phoneEntriesOnly, setPhoneEntriesOnly] = useState(false); // Phone list: hide days without entries (view only)
  const lastSaveTime = useRef(0); // Track when we last saved to prevent immediate reload
  const weeklyReportCache = useRef({});
  const lastLoadedWeeklyRef = useRef({ month: null, year: null, municipality: null });
  // Tracks what Firestore already has — only diff against this on Save Data
  const firestoreBaselineRef = useRef({});

  // Keep ref synchronized with state
  useEffect(() => {
    weeklyReportDataRef.current = weeklyReportData;
  }, [weeklyReportData]);

  // Cache for barangays and concern types
  const barangaysCache = useRef(null);
  const concernTypesCache = useRef(null);

  // Municipality tabs state - moved to top of component

  // Clear data options state
  const [showClearOptions, setShowClearOptions] = useState(false);
  const [showClearModal, setShowClearModal] = useState(false);
  const [selectedClearMunicipality, setSelectedClearMunicipality] = useState("");


  // Excel Import States
  const [isImportingExcel, setIsImportingExcel] = useState(false);
  const [excelFile, setExcelFile] = useState(null);

  // Photo Upload States
  const [showPhotoUploadDialog, setShowPhotoUploadDialog] = useState(false);
  const [currentPhotoEntry, setCurrentPhotoEntry] = useState(null);
  const [photoRows, setPhotoRows] = useState([{ id: 1, beforePhotos: [], afterPhotos: [], beforePreviews: [], afterPreviews: [] }]);
  const [isUploadingPhotos, setIsUploadingPhotos] = useState(false);
  const [isCompressingPhotos, setIsCompressingPhotos] = useState(false);
  const [showPhotoViewDialog, setShowPhotoViewDialog] = useState(false);
  const [viewingPhotos, setViewingPhotos] = useState(null);
  const [showInstructionsModal, setShowInstructionsModal] = useState(false);

  // Search and Action Taken Count States
  const [searchTerm, setSearchTerm] = useState("");
  const [showActionTakenModal, setShowActionTakenModal] = useState(false);

  // Ref for debouncing remarks updates
  const remarksDebounceRef = useRef(null);

  // FIXED: Data now saves ONLY to Firestore (live database)
  // User must click "Save Data" button to save changes
  // NO localStorage is used for data storage (only Firestore)

  // Municipalities by district
  const municipalitiesByDistrict = {
    "District 1": ["Abucay", "Hermosa", "Orani", "Samal"],
    "District 2": ["Balanga City", "Limay", "Orion", "Pilar"],
    "District 3": ["Bagac", "Dinalupihan", "Mariveles", "Morong"]
  };

  // Concern types for dropdown
  const concernTypes = [
    "Security Issue",
    "Traffic Violation",
    "Public Disturbance",
    "Emergency Response",
    "Community Service",
    "Environmental Concern",
    "Health Issue",
    "Infrastructure Problem",
    "Crime Report",
    "Other"
  ];

  // Months and years
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  // Fixed list to ensure 2025 is always available in the dropdown
  const years = ["2024", "2025", "2026", "2027", "2028", "2029", "2030"];

  // Duplicate January 2025 data to January 2026 for all municipalities
  const duplicateJan2025To2026 = async () => {
    if (!isAdmin) return;
    if (isDuplicatingJan) return;

    try {
      setIsDuplicatingJan(true);
      // Build municipality list from both configured list and actual Firestore subcollections
      const configured = Object.values(municipalitiesByDistrict).flat();
      const muniSet = new Set(configured);
      try {
        const weeklyReportsRef = collection(db, 'commandCenter', 'weeklyReports');
        const muniSnap = await getDocs(weeklyReportsRef);
        muniSnap.forEach(docRef => muniSet.add(docRef.id));
      } catch (e) {
        console.warn('⚠️ Unable to enumerate municipalities from Firestore, proceeding with configured list only');
      }
      const municipalities = Array.from(muniSet);
      let duplicated = 0;
      let skipped = 0;
      let missing = 0;

      for (const municipality of municipalities) {
        try {
          const sourceId = `January_2025`;
          const targetId = `January_2026`;
          const sourceRef = doc(db, 'commandCenter', 'weeklyReports', municipality, sourceId);
          const targetRef = doc(db, 'commandCenter', 'weeklyReports', municipality, targetId);

          const [sourceSnap, targetSnap] = await Promise.all([getDoc(sourceRef), getDoc(targetRef)]);

          if (!sourceSnap.exists()) {
            missing++;
            continue;
          }
          // If target exists but has no useful data, allow overwrite
          let targetHasData = false;
          if (targetSnap.exists()) {
            const tData = targetSnap.data() || {};
            const tWeekly = tData.weeklyReportData || (tData.data && tData.data.weeklyReportData) || {};
            targetHasData = tWeekly && Object.keys(tWeekly).length > 0;
          }
          if (targetSnap.exists() && targetHasData) {
            skipped++;
            continue;
          }

          const data = sourceSnap.data() || {};
          // Handle various legacy/new shapes
          let srcWeekly = null;
          if (data.weeklyReportData) {
            srcWeekly = data.weeklyReportData;
          } else if (data.data && data.data.weeklyReportData) {
            srcWeekly = data.data.weeklyReportData;
          } else if (data.data && typeof data.data === 'object') {
            // Legacy shape: direct date keys under data
            srcWeekly = data.data;
          } else {
            // Try detect direct date keys at root
            const possibleDates = Object.keys(data || {}).filter(k => /^(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4}$/.test(k));
            if (possibleDates.length > 0) {
              srcWeekly = {};
              possibleDates.forEach(k => { srcWeekly[k] = data[k]; });
            } else {
              srcWeekly = {};
            }
          }
          const transformed = {};

          // Transform date keys from ", 2025" to ", 2026" if they look like date strings
          Object.keys(srcWeekly).forEach((dateKey) => {
            let newKey = dateKey;
            if (typeof dateKey === 'string' && /,\s*2025$/.test(dateKey)) {
              newKey = dateKey.replace(/,\s*2025$/, ', 2026');
            }
            transformed[newKey] = srcWeekly[dateKey];
          });

          const payload = {
            ...data,
            selectedMonth: 'January',
            selectedYear: '2026',
            activeMunicipalityTab: municipality,
            weeklyReportData: transformed,
            savedAt: new Date().toISOString(),
            duplicatedFrom: 'January_2025'
          };

          // Overwrite if needed (merge: false), even when target existed without data
          await setDoc(targetRef, payload, { merge: false });
          duplicated++;
        } catch (err) {
          console.error('❌ Duplicate error for municipality', municipality, err);
          // continue to next municipality
        }
      }

      if (duplicated > 0) {
        toast.success(`Duplicated: ${duplicated}, Skipped (exists): ${skipped}, Missing source: ${missing}`);
      } else {
        toast.info(`No documents duplicated. Skipped: ${skipped}, Missing: ${missing}`);
      }
    } catch (error) {
      console.error('❌ Error duplicating January 2025 to 2026:', error);
      toast.error('Error duplicating data');
    } finally {
      setIsDuplicatingJan(false);
    }
  };

  // Generalized: Duplicate January data from a selected year to another selected year for all municipalities
  const duplicateJanuaryFromTo = async (fromYear, toYear) => {
    if (!isAdmin) return;
    if (isDuplicatingJan) return;
    if (!fromYear || !toYear) return;
    try {
      setIsDuplicatingJan(true);
      const configured = Object.values(municipalitiesByDistrict).flat();
      const muniSet = new Set(configured);
      try {
        const weeklyReportsRef = collection(db, 'commandCenter', 'weeklyReports');
        const muniSnap = await getDocs(weeklyReportsRef);
        muniSnap.forEach(docRef => muniSet.add(docRef.id));
      } catch (e) {
        console.warn('⚠️ Unable to enumerate municipalities from Firestore, proceeding with configured list only');
      }
      const municipalities = Array.from(muniSet);
      let duplicated = 0;
      let skipped = 0;
      let missing = 0;

      for (const municipality of municipalities) {
        try {
          const sourceId = `January_${fromYear}`;
          const targetId = `January_${toYear}`;
          const sourceRef = doc(db, 'commandCenter', 'weeklyReports', municipality, sourceId);
          const targetRef = doc(db, 'commandCenter', 'weeklyReports', municipality, targetId);

          const [sourceSnap, targetSnap] = await Promise.all([getDoc(sourceRef), getDoc(targetRef)]);

          if (!sourceSnap.exists()) {
            missing++;
            continue;
          }
          let targetHasData = false;
          if (targetSnap.exists()) {
            const tData = targetSnap.data() || {};
            const tWeekly = tData.weeklyReportData || (tData.data && tData.data.weeklyReportData) || {};
            targetHasData = tWeekly && Object.keys(tWeekly).length > 0;
          }
          if (targetSnap.exists() && targetHasData) {
            skipped++;
            continue;
          }

          const data = sourceSnap.data() || {};
          let srcWeekly = null;
          if (data.weeklyReportData) {
            srcWeekly = data.weeklyReportData;
          } else if (data.data && data.data.weeklyReportData) {
            srcWeekly = data.data.weeklyReportData;
          } else if (data.data && typeof data.data === 'object') {
            srcWeekly = data.data;
          } else {
            const possibleDates = Object.keys(data || {}).filter(k => /^(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4}$/.test(k));
            if (possibleDates.length > 0) {
              srcWeekly = {};
              possibleDates.forEach(k => { srcWeekly[k] = data[k]; });
            } else {
              srcWeekly = {};
            }
          }
          const transformed = {};

          // Replace trailing year in date-like keys
          const yearRegex = new RegExp(`,\\s*${fromYear}$`);
          Object.keys(srcWeekly).forEach((dateKey) => {
            let newKey = dateKey;
            if (typeof dateKey === 'string' && yearRegex.test(dateKey)) {
              newKey = dateKey.replace(yearRegex, `, ${toYear}`);
            }
            transformed[newKey] = srcWeekly[dateKey];
          });

          const payload = {
            ...data,
            selectedMonth: 'January',
            selectedYear: String(toYear),
            activeMunicipalityTab: municipality,
            weeklyReportData: transformed,
            savedAt: new Date().toISOString(),
            duplicatedFrom: `January_${fromYear}`
          };

          await setDoc(targetRef, payload, { merge: false });
          duplicated++;
        } catch (err) {
          console.error('❌ Duplicate error for municipality', municipality, err);
        }
      }

      if (duplicated > 0) {
        toast.success(`Duplicated: ${duplicated}, Skipped (exists): ${skipped}, Missing source: ${missing}`);
      } else {
        toast.info(`No documents duplicated. Skipped: ${skipped}, Missing: ${missing}`);
      }
    } catch (error) {
      console.error(`❌ Error duplicating January ${fromYear} to ${toYear}:`, error);
      toast.error('Error duplicating data');
    } finally {
      setIsDuplicatingJan(false);
    }
  };

  // Generalized: Duplicate data from any selected month/year to another month/year for all municipalities
  const duplicateMonthFromTo = async (fromMonth, fromYear, toMonth, toYear) => {
    if (!isAdmin) return;
    if (isDuplicatingJan) return;
    if (!fromMonth || !fromYear || !toMonth || !toYear) return;
    try {
      setIsDuplicatingJan(true);
      const configured = Object.values(municipalitiesByDistrict).flat();
      const muniSet = new Set(configured);
      try {
        const weeklyReportsRef = collection(db, 'commandCenter', 'weeklyReports');
        const muniSnap = await getDocs(weeklyReportsRef);
        muniSnap.forEach(docRef => muniSet.add(docRef.id));
      } catch (e) {
        console.warn('⚠️ Unable to enumerate municipalities from Firestore, proceeding with configured list only');
      }
      const municipalities = Array.from(muniSet);
      let duplicated = 0;
      let skipped = 0;
      let missing = 0;

      for (const municipality of municipalities) {
        try {
          const sourceId = `${fromMonth}_${fromYear}`;
          const targetId = `${toMonth}_${toYear}`;
          const sourceRef = doc(db, 'commandCenter', 'weeklyReports', municipality, sourceId);
          const targetRef = doc(db, 'commandCenter', 'weeklyReports', municipality, targetId);

          const [sourceSnap, targetSnap] = await Promise.all([getDoc(sourceRef), getDoc(targetRef)]);

          if (!sourceSnap.exists()) { missing++; continue; }

          let targetHasData = false;
          if (targetSnap.exists()) {
            const tData = targetSnap.data() || {};
            const tWeekly = tData.weeklyReportData || (tData.data && tData.data.weeklyReportData) || {};
            targetHasData = tWeekly && Object.keys(tWeekly).length > 0;
          }
          if (targetSnap.exists() && targetHasData) { skipped++; continue; }

          const data = sourceSnap.data() || {};
          let srcWeekly = null;
          if (data.weeklyReportData) srcWeekly = data.weeklyReportData;
          else if (data.data && data.data.weeklyReportData) srcWeekly = data.data.weeklyReportData;
          else if (data.data && typeof data.data === 'object') srcWeekly = data.data;
          else {
            const possibleDates = Object.keys(data || {}).filter(k => /^(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4}$/.test(k));
            srcWeekly = possibleDates.length > 0 ? Object.fromEntries(possibleDates.map(k => [k, data[k]])) : {};
          }

          const transformed = {};
          const monthYearRegex = new RegExp(`^${fromMonth} (\\d{1,2}),\\s*${fromYear}$`);
          const yearOnlyRegex = new RegExp(`,\\s*${fromYear}$`);
          Object.keys(srcWeekly).forEach((dateKey) => {
            let newKey = dateKey;
            if (typeof dateKey === 'string' && monthYearRegex.test(dateKey)) {
              newKey = dateKey.replace(monthYearRegex, `${toMonth} $1, ${toYear}`);
            } else if (typeof dateKey === 'string' && yearOnlyRegex.test(dateKey)) {
              newKey = dateKey.replace(yearOnlyRegex, `, ${toYear}`);
            }
            transformed[newKey] = srcWeekly[dateKey];
          });

          const payload = {
            ...data,
            selectedMonth: toMonth,
            selectedYear: String(toYear),
            activeMunicipalityTab: municipality,
            weeklyReportData: transformed,
            savedAt: new Date().toISOString(),
            duplicatedFrom: `${fromMonth}_${fromYear}`
          };

          await setDoc(targetRef, payload, { merge: false });
          duplicated++;
        } catch (err) {
          console.error('❌ Duplicate error for municipality', municipality, err);
        }
      }

      if (duplicated > 0) {
        toast.success(`Duplicated: ${duplicated}, Skipped (exists): ${skipped}, Missing source: ${missing}`);
      } else {
        toast.info(`No documents duplicated. Skipped: ${skipped}, Missing: ${missing}`);
      }
    } catch (error) {
      console.error(`❌ Error duplicating ${fromMonth} ${fromYear} to ${toMonth} ${toYear}:`, error);
      toast.error('Error duplicating data');
    } finally {
      setIsDuplicatingJan(false);
    }
  };

  // Generate dates for selected month and year
  const generateDates = (month, year) => {
    const dates = [];
    const daysInMonth = new Date(year, months.indexOf(month) + 1, 0).getDate();

    for (let day = 1; day <= daysInMonth; day++) {
      dates.push(`${month} ${day}, ${year}`);
    }
    return dates;
  };

  // Normalize any Excel/JS date value to our exact date key in UTC (prevents timezone shifts)
  const toDateKeyUTC = (year, monthIndex, day) => {
    const utcDate = new Date(Date.UTC(year, monthIndex, day));
    return utcDate.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC"
    });
  };

  const parseExcelDateToKey = (value) => {
    try {
      if (value == null || value === '') return null;
      if (typeof value === 'number') {
        // Excel serial date to UTC date: base is 1899-12-30, no DST/locale impact
        const base = Date.UTC(1899, 11, 30);
        const millis = base + Math.round(value) * 24 * 60 * 60 * 1000;
        const d = new Date(millis);
        if (!isNaN(d.getTime())) {
          return toDateKeyUTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
        }
        return null;
      }
      const d = new Date(value);
      if (!isNaN(d.getTime())) {
        return toDateKeyUTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
      }
      return null;
    } catch (e) {
      return null;
    }
  };

  const currentDates = useMemo(() => generateDates(selectedMonth, selectedYear), [selectedMonth, selectedYear]);

  // Pre-filtered barangays for the current active municipality tab (memoized to prevent lag during typing)
  const availableBarangays = useMemo(() => {
    if (!activeMunicipalityTab) return importedBarangays;
    const normalizedTab = activeMunicipalityTab.toLowerCase().replace(/\s+city$/i, '').trim();
    return importedBarangays.filter(barangay => {
      const normalizedBarangay = barangay.municipality.toLowerCase().replace(/\s+city$/i, '').trim();
      return normalizedBarangay === normalizedTab;
    });
  }, [importedBarangays, activeMunicipalityTab]);

  // Pre-filtered concern types for the current active municipality tab (memoized)
  const availableConcernTypes = useMemo(() => {
    if (!importedConcernTypes || importedConcernTypes.length === 0) return [];
    if (!activeMunicipalityTab) return importedConcernTypes;
    const normalizedTab = activeMunicipalityTab.toLowerCase().replace(/\s+city$/i, '').trim();
    return importedConcernTypes.filter(type => {
      if (type.municipality === "All Municipalities") return true;
      const normalizedType = type.municipality.toLowerCase().replace(/\s+city$/i, '').trim();
      return normalizedType === normalizedTab;
    });
  }, [importedConcernTypes, activeMunicipalityTab]);

  // Wrapper function for Firestore save operations with quota checking
  const saveWithQuotaCheck = useCallback(async (saveOperation, operationName = "Save") => {
    if (isReadOnly) {
      const message = 'View-only access: you do not have permission to modify Command Center data.';
      toast.error(message);
      showError(message);
      return { success: false, error: message };
    }
    if (isBlocked) {
      const message = `⚠️ Firestore quota exceeded! You can save data again at ${blockedUntil?.toLocaleString("en-PH", {
        dateStyle: "medium",
        timeStyle: "short",
      })}. Time remaining: ${timeLeft}`;
      toast.error(message);
      showError(message);
      return { success: false, error: message, quotaExceeded: true };
    }

    try {
      const result = await executeWithQuotaCheck(saveOperation);

      if (result.quotaExceeded) {
        const message = `⚠️ Firestore quota exceeded! Pwede ka ulit mag-save sa ${result.resetTime?.toLocaleString("en-PH", {
          dateStyle: "medium",
          timeStyle: "short",
        })}.`;
        toast.error(message);
        showError(message);
      }

      return result;
    } catch (error) {
      console.error(`❌ Error in ${operationName}:`, error);
      return { success: false, error: error.message };
    }
  }, [isBlocked, blockedUntil, timeLeft, executeWithQuotaCheck, showError]);

  // Enhanced debug function to check all Firestore collections and data
  const debugFirestoreDocuments = async () => {
    try {
      console.log('🔍 COMPREHENSIVE FIRESTORE DEBUG - Starting analysis...');

      // Check if database is available
      if (!db) {
        console.error('❌ Firestore database not available');
        return;
      }

      console.log('✅ Firestore database connection OK');

      // List all available collections
      console.log('📂 Checking available collections...');
      try {
        // Check common collections that might contain Command Center data
        const collectionsToCheck = ['commandCenter', 'weeklyReports', 'reports', 'barangays', 'concernTypes'];

        for (const collectionName of collectionsToCheck) {
          try {
            const querySnapshot = await getDocs(collection(db, collectionName));
            const documents = [];
            querySnapshot.forEach((doc) => {
              const data = doc.data();
              documents.push({
                id: doc.id,
                dataKeys: Object.keys(data),
                hasData: !!data.data,
                hasWeeklyReportData: !!(data.data && data.data.weeklyReportData),
                hasWeeklyData: !!data.weeklyReportData,
                dataStructure: typeof data
              });
            });

            console.log(`📋 Collection "${collectionName}":`, {
              exists: true,
              documentCount: documents.length,
              documents: documents
            });

            // Check for pattern matches in this collection
            if (selectedMonth && selectedYear) {
              const currentPattern = `${selectedMonth}_${selectedYear}`;
              const matchingDocs = documents.filter(doc =>
                doc.id.includes(currentPattern) ||
                doc.id.includes(selectedMonth) ||
                doc.id.includes(selectedYear)
              );
              if (matchingDocs.length > 0) {
                console.log(`🎯 Found potential matches in "${collectionName}":`, matchingDocs);
              }
            }

          } catch (collectionError) {
            console.log(`📋 Collection "${collectionName}": Does not exist or no access`);
          }
        }

      } catch (error) {
        console.error('❌ Error checking collections:', error);
      }

    } catch (error) {
      console.error('❌ Error in comprehensive Firestore debug:', error);
    }
  };

  // Manual data loading function for testing different paths
  const testDataLoading = async (collectionName, documentId) => {
    try {
      console.log(`🧪 TESTING: Loading from ${collectionName}/${documentId}`);

      const docRef = doc(db, collectionName, documentId);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const data = docSnap.data();
        console.log(`✅ TEST SUCCESS: Found document ${collectionName}/${documentId}:`, {
          dataKeys: Object.keys(data),
          hasData: !!data.data,
          hasWeeklyReportData: !!(data.data && data.data.weeklyReportData),
          hasDirectWeeklyData: !!data.weeklyReportData,
          fullData: data
        });

        // Try to load this data into the Command Center
        if (data.data && data.data.weeklyReportData) {
          console.log('🔄 Loading nested data structure...');
          setWeeklyReportData(data.data.weeklyReportData);
        } else if (data.weeklyReportData) {
          console.log('🔄 Loading direct data structure...');
          setWeeklyReportData(data.weeklyReportData);
        } else {
          console.log('⚠️ No recognizable weekly report data structure found');
        }

      } else {
        console.log(`❌ TEST FAILED: Document ${collectionName}/${documentId} does not exist`);
      }

    } catch (error) {
      console.error(`❌ TEST ERROR: Error loading ${collectionName}/${documentId}:`, error);
    }
  };

  // Add test function to window for manual testing
  useEffect(() => {
    window.testCommandCenterData = testDataLoading;
    console.log('🧪 Test function available: window.testCommandCenterData("collectionName", "documentId")');
  }, []);

  // Load data from Firestore on component mount
  useEffect(() => {
    loadBarangaysFromFirestore();
    loadConcernTypesFromFirestore();
  }, []);

  // Cleanup debounce timeout when photo upload dialog closes
  useEffect(() => {
    return () => {
      if (remarksDebounceRef.current) {
        clearTimeout(remarksDebounceRef.current);
      }
    };
  }, [showPhotoUploadDialog]);

  // Set default active municipality tab when component loads
  useEffect(() => {
    if (!activeMunicipalityTab) {
      const defaultMunicipality = userMunicipality || Object.values(municipalitiesByDistrict).flat()[0];
      if (defaultMunicipality) {
        setActiveMunicipalityTab(defaultMunicipality);
        setSelectedReportMunicipality(defaultMunicipality);
      }
    }
  }, [importedBarangays, activeMunicipalityTab, userMunicipality]);

  // Auto-save when data changes (after 2 seconds of inactivity)
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    if (!selectedMonth || !selectedYear || !activeMunicipalityTab) return;

    // Don't auto-save if user is actively typing
    const autoSaveTimer = setTimeout(() => {
      console.log('💾 Auto-saving data...');
      handleSaveWeeklyReport(true, true); // Skip reload & silent save
    }, 4000); // 4 seconds after last change

    return () => clearTimeout(autoSaveTimer);
  }, [hasUnsavedChanges, weeklyReportData, selectedMonth, selectedYear, activeMunicipalityTab]);

  // Load weekly report data when year/municipality/month changes with debouncing
  useEffect(() => {
    // Allow load on initial mount or when month/year/municipality changes
    const isInitialMount = lastLoadedWeeklyRef.current.month === null;

    // Skip if we don't have required values
    if (!selectedMonth || !selectedYear) {
      console.log('⏸️ Skipping load - missing month or year');
      return;
    }

    // Wait for municipality to be set
    if (!activeMunicipalityTab || activeMunicipalityTab === '') {
      console.log('⏸️ Skipping load - waiting for municipality to be set');
      return;
    }

    // Check if this is the same as what we already loaded
    const cacheKey = `${selectedMonth}-${selectedYear}-${activeMunicipalityTab}`;
    const isSameAsLast = lastLoadedWeeklyRef.current.month === selectedMonth &&
      lastLoadedWeeklyRef.current.year === selectedYear &&
      lastLoadedWeeklyRef.current.municipality === activeMunicipalityTab;

    // On initial mount, always load
    // After that, only load if something changed
    if (isSameAsLast && !isInitialMount) {
      console.log('✅ Already loaded this data:', cacheKey);
      return;
    }

    // Load the data
    console.log('📥 Loading data for:', { selectedMonth, selectedYear, activeMunicipalityTab });
    loadWeeklyReportData();
  }, [selectedMonth, selectedYear, activeMunicipalityTab]);

  // Removed real-time listener - back to simple manual refresh model
  // Data updates only when:
  // 1. Page loads/refreshes  
  // 2. After photo upload (auto-save triggers reload)
  // 3. After clicking "Save Data" button

  // Component initialization - removed local storage usage



  // Removed local storage functionality - data now comes from Firestore only

  // Find and load available data from Firestore
  const findAndLoadAvailableData = async () => {
    try {
      console.log('🔍 Searching for any available data in nested structure...');

      // Search in the nested structure: commandCenter > weeklyReports > [municipalities]
      try {
        const weeklyReportsRef = collection(db, 'commandCenter', 'weeklyReports');
        const municipalitySnapshot = await getDocs(weeklyReportsRef);

        if (!municipalitySnapshot.empty) {
          console.log(`📊 Found ${municipalitySnapshot.size} municipalities in weeklyReports`);

          // Check each municipality
          for (const municipalityDoc of municipalitySnapshot.docs) {
            const municipalityName = municipalityDoc.id;

            if (!isAdmin && userMunicipality && municipalityName.toLowerCase() !== userMunicipality.toLowerCase()) {
              continue;
            }
            console.log(`🔍 Checking municipality: ${municipalityName}`);

            // Get all month/year documents for this municipality
            const monthsRef = collection(db, 'commandCenter', 'weeklyReports', municipalityName);
            const monthsSnapshot = await getDocs(monthsRef);

            if (!monthsSnapshot.empty) {
              console.log(`📊 Found ${monthsSnapshot.size} month documents for ${municipalityName}`);

              // Check each month document
              for (const monthDoc of monthsSnapshot.docs) {
                const data = monthDoc.data();
                const monthDocId = monthDoc.id;

                console.log(`🔍 Checking ${municipalityName}/${monthDocId}:`, Object.keys(data));

                if (data.weeklyReportData && Object.keys(data.weeklyReportData).length > 0) {
                  console.log('✅ Found available data! Loading...', Object.keys(data.weeklyReportData).slice(0, 3));
                  setWeeklyReportData(data.weeklyReportData);
                  firestoreBaselineRef.current = JSON.parse(JSON.stringify(data.weeklyReportData));

                  // Extract month/year from document ID or data
                  const monthYearMatch = monthDocId.match(/([A-Za-z]+)_(\d{4})/);
                  if (monthYearMatch) {
                    const [, month, year] = monthYearMatch;
                    console.log(`📅 Auto-setting month/year to: ${month} ${year}`);
                    setSelectedMonth(month);
                    setSelectedYear(year);
                  } else if (data.selectedMonth && data.selectedYear) {
                    console.log(`📅 Auto-setting from data: ${data.selectedMonth} ${data.selectedYear}`);
                    setSelectedMonth(data.selectedMonth);
                    setSelectedYear(data.selectedYear);
                  }

                  // Set the municipality tab
                  if (municipalityName !== 'All') {
                    console.log(`📍 Auto-setting municipality to: ${municipalityName}`);
                    setActiveMunicipalityTab(municipalityName);
                  }

                  return true;
                }
              }
            }
          }
        }
      } catch (error) {
        console.log('❌ Error checking nested structure:', error);
      }

      // Fallback to old structure search
      console.log('🔄 Falling back to old structure search...');
      const collections = ['commandCenter', 'weeklyReports'];

      for (const collectionName of collections) {
        try {
          const querySnapshot = await getDocs(collection(db, collectionName));

          if (!querySnapshot.empty) {
            console.log(`📊 Found ${querySnapshot.size} documents in ${collectionName}`);

            for (const doc of querySnapshot.docs) {
              const data = doc.data();
              console.log(`🔍 Checking document ${doc.id}:`, Object.keys(data));

              let weeklyData = null;
              if (data.weeklyReportData && Object.keys(data.weeklyReportData).length > 0) {
                weeklyData = data.weeklyReportData;
              } else if (data.data && data.data.weeklyReportData && Object.keys(data.data.weeklyReportData).length > 0) {
                weeklyData = data.data.weeklyReportData;
              }

              if (weeklyData) {
                console.log('✅ Found available data in old structure! Loading...', Object.keys(weeklyData).slice(0, 3));
                setWeeklyReportData(weeklyData);
                firestoreBaselineRef.current = JSON.parse(JSON.stringify(weeklyData));
                return true;
              }
            }
          }
        } catch (error) {
          console.log(`❌ Error checking collection ${collectionName}:`, error);
        }
      }

      console.log('❌ No available data found in any structure');
      return false;
    } catch (error) {
      console.error('❌ Error searching for available data:', error);
      return false;
    }
  };

  // Load weekly report data from Firestore
  const loadWeeklyReportData = async () => {
    console.log('📥 ========== LOAD OPERATION STARTED ==========');
    console.log('📋 Load Parameters:', {
      selectedMonth,
      selectedYear,
      activeMunicipalityTab,
      hasSelectedMonth: !!selectedMonth,
      hasSelectedYear: !!selectedYear
    });

    if (!selectedMonth || !selectedYear) {
      console.log('❌ loadWeeklyReportData: No month or year selected');
      return;
    }

    // FIXED: Load ONLY from Firestore - NO localStorage
    // This ensures all data is live and synchronized across all devices
    console.log('🔄 Loading data ONLY from Firestore (live sync)');

    // ALWAYS load from Firestore for latest data
    console.log(`🔄 Checking Firestore for latest data...`);
    console.log(`📊 Available months in allMonthsData:`, Object.keys(allMonthsData));
    setIsLoadingWeeklyReports(true);
    try {
      // NEW: Load from nested collection structure: commandCenter > weeklyReports > Municipality > MonthYear
      const monthYear = `${selectedMonth}_${selectedYear}`;
      const municipality = activeMunicipalityTab || 'All';
      const reportKey = `${monthYear}${activeMunicipalityTab ? `_${activeMunicipalityTab}` : ''}`;

      console.log('🔍 Loading from nested collection structure:', {
        selectedMonth,
        selectedYear,
        activeMunicipalityTab,
        monthYear,
        municipality,
        expectedPath: `commandCenter/weeklyReports/${municipality}/${monthYear}`
      });

      console.log('🔑 Exact Firestore path we will query:', `commandCenter/weeklyReports/${municipality}/${monthYear}`);
      console.log('🔑 Municipality from user:', userMunicipality);
      console.log('🔑 Active tab:', activeMunicipalityTab);
      console.log('🔑 Month/Year:', `${selectedMonth}/${selectedYear}`);

      // CRITICAL: Log what we're looking for
      console.log('📋 Looking for data saved with these exact values:');
      console.log('   - Municipality:', municipality);
      console.log('   - Month:', selectedMonth);
      console.log('   - Year:', selectedYear);
      console.log('   - Document ID:', monthYear);

      // CRITICAL CHECK: Verify municipality is set
      if (!activeMunicipalityTab || activeMunicipalityTab === '') {
        console.error('🚨 CRITICAL: activeMunicipalityTab is empty! Cannot load data!');
        console.error('🚨 userMunicipality:', userMunicipality);
        showError('Municipality not set. Please refresh the page.');
        setIsLoadingWeeklyReports(false);
        return;
      }

      // Try to load from the nested structure first
      let result = null;
      if (activeMunicipalityTab) {
        try {
          // Check if data was split by weeks first (split documents contain detailed data when size is large)
          const summaryDocRef = doc(db, 'commandCenter', 'weeklyReports', municipality, `${monthYear}_summary`);
          const summarySnap = await getDoc(summaryDocRef);

          if (summarySnap.exists() && summarySnap.data().isSplit) {
            console.log('📦 Found split data, loading all weeks...');
            const summaryData = summarySnap.data();
            const weeks = summaryData.weeks || [];
            const weekList = (Array.isArray(weeks) && weeks.length > 0) ? weeks : [1, 2, 3, 4, 5];
            const weekPromises = weekList.map(async (weekInfo) => {
              const weekNum = typeof weekInfo === 'object' && weekInfo ? (weekInfo.weekNumber || 1) : weekInfo;
              const weekDocRef = doc(db, 'commandCenter', 'weeklyReports', municipality, `${monthYear}_week${weekNum}`);
              const weekSnap = await getDoc(weekDocRef);
              return weekSnap.exists() ? weekSnap.data() : null;
            });

            const weekDocs = await Promise.all(weekPromises);

            // Merge all week data into one object
            const mergedWeeklyData = {};
            weekDocs.forEach(weekDoc => {
              if (weekDoc && weekDoc.weeklyReportData) {
                Object.assign(mergedWeeklyData, weekDoc.weeklyReportData);
              }
            });

            result = {
              success: true,
              data: {
                ...summaryData,
                weeklyReportData: mergedWeeklyData
              }
            };
            console.log(`✅ Merged ${weekDocs.length} week documents with ${Object.keys(mergedWeeklyData).length} total dates`);
          } else {
            // Load single document
            const docRef = doc(db, 'commandCenter', 'weeklyReports', municipality, monthYear);
            const docSnap = await getDoc(docRef);

            if (docSnap.exists()) {
              const docData = docSnap.data();
              if (docData.isSplit) {
                console.log('📦 Single doc marked as split, loading weeks 1 to 5...');
                const weekPromises = [1, 2, 3, 4, 5].map(async (weekNum) => {
                  const weekDocRef = doc(db, 'commandCenter', 'weeklyReports', municipality, `${monthYear}_week${weekNum}`);
                  const weekSnap = await getDoc(weekDocRef);
                  return weekSnap.exists() ? weekSnap.data() : null;
                });
                const weekDocs = await Promise.all(weekPromises);
                const mergedWeeklyData = {};
                weekDocs.forEach(weekDoc => {
                  if (weekDoc && weekDoc.weeklyReportData) {
                    Object.assign(mergedWeeklyData, weekDoc.weeklyReportData);
                  }
                });
                result = {
                  success: true,
                  data: {
                    ...docData,
                    weeklyReportData: mergedWeeklyData
                  }
                };
              } else {
                result = {
                  success: true,
                  data: docData
                };
                console.log('✅ Found data in single document structure:', docData);
              }
            } else {
              console.log('❌ No document found in nested structure');
              result = { success: false, data: null };
            }
          }
        } catch (error) {
          console.error('❌ Error loading from nested structure:', error);
          result = { success: false, data: null, error };
        }
      }

      // Fallback to old structure if nested doesn't work
      if (!result || !result.success) {
        console.log('🔄 Trying fallback to old structure...');
        result = await getWeeklyReport(reportKey);
      }

      console.log('🔍 Firestore Query Result:', {
        success: result.success,
        hasData: !!result.data,
        dataKeys: result.data ? Object.keys(result.data) : [],
        hasWeeklyReportData: !!(result.data && result.data.weeklyReportData),
        weeklyReportDataKeys: result.data && result.data.weeklyReportData ? Object.keys(result.data.weeklyReportData) : [],
        error: result.error
      });

      if (result.success && result.data && Object.keys(result.data).length > 0) {
        console.log('📊 Found data in Firestore:', result.data);
        console.log('📋 Data structure keys:', Object.keys(result.data));

        let weeklyData = null;

        // Try different data structure patterns
        if (result.data.weeklyReportData) {
          // New structure: { weeklyReportData: {...}, selectedBarangay: "...", ... }
          console.log('📊 Using new data structure (weeklyReportData)');
          weeklyData = result.data.weeklyReportData;
        } else if (result.data.data && result.data.data.weeklyReportData) {
          // Nested structure: { data: { weeklyReportData: {...}, ... } }
          console.log('📊 Using nested data structure (data.weeklyReportData)');
          weeklyData = result.data.data.weeklyReportData;
        } else if (result.data.data && typeof result.data.data === 'object') {
          // Legacy structure: { data: { "January 1, 2024": [...], ... } }
          console.log('📊 Using legacy data structure (direct data)');
          weeklyData = result.data.data;
        } else {
          // Direct structure: { "January 1, 2024": [...], ... }
          console.log('📊 Checking for direct date structure');
          const dateKeys = Object.keys(result.data).filter(key =>
            key.includes('January') || key.includes('February') || key.includes('March') ||
            key.includes('April') || key.includes('May') || key.includes('June') ||
            key.includes('July') || key.includes('August') || key.includes('September') ||
            key.includes('October') || key.includes('November') || key.includes('December')
          );
          if (dateKeys.length > 0) {
            console.log('📊 Using direct date structure');
            weeklyData = result.data;
          }
        }

        if (weeklyData && Object.keys(weeklyData).length > 0) {
          console.log('✅ Loading weekly data with', Object.keys(weeklyData).length, 'dates');
          console.log('📋 Sample data keys:', Object.keys(weeklyData).slice(0, 5));
          console.log('📋 Sample data entry:', Object.keys(weeklyData).length > 0 ? weeklyData[Object.keys(weeklyData)[0]] : 'No data');

          // Log photo data
          const photoDates = Object.entries(weeklyData).filter(([date, entries]) =>
            Array.isArray(entries) && entries.some(entry => entry.photos)
          );
          console.log('📸 Loaded data contains photos for', photoDates.length, 'dates');
          if (photoDates.length > 0) {
            console.log('📸 Photo details:', photoDates.slice(0, 3).map(([date, entries]) => ({
              date,
              entriesWithPhotos: entries.filter(e => e.photos).length
            })));
          }

          // CRITICAL: ALWAYS use Firestore data - it's the ONLY source of truth
          console.log('✅ Using Firestore data as ONLY source of truth');
          console.log('📊 Firestore has', Object.keys(weeklyData).length, 'dates');

          const firestoreCount = Object.values(weeklyData).reduce((sum, entries) =>
            sum + (Array.isArray(entries) ? entries.length : 0), 0
          );
          console.log('📊 Firestore has', firestoreCount, 'total entries');

          let finalData = weeklyData; // Always use Firestore!

          // NO localStorage - Firestore is the single source of truth

          console.log('📊 Setting weeklyReportData state with', Object.keys(finalData).length, 'dates');

          // Count entries to verify we're loading everything
          const loadedEntriesCount = Object.values(finalData).reduce((sum, entries) =>
            sum + (Array.isArray(entries) ? entries.length : 0), 0
          );
          console.log('📋 Total entries loaded:', loadedEntriesCount);

          // Log a sample to verify structure
          const sampleDate = Object.keys(finalData).find(date => {
            const entries = finalData[date];
            return Array.isArray(entries) && entries.length > 0;
          });
          if (sampleDate) {
            console.log('📋 Sample date with entries:', {
              date: sampleDate,
              entriesCount: finalData[sampleDate].length,
              firstEntry: finalData[sampleDate][0]
            });
          }

          // CRITICAL FIX: Update state directly without clearing first
          // The old pattern (clear → timeout → set) caused data to disappear temporarily
          // This new pattern updates immediately and reliably
          setWeeklyReportData(finalData);
          setDataVersion(prev => prev + 1); // Force re-render
          console.log('✅ State updated successfully with', Object.keys(finalData).length, 'dates and', loadedEntriesCount, 'entries');

          // Snapshot what Firestore has so Save Data only sends NEW/changed entries
          firestoreBaselineRef.current = JSON.parse(JSON.stringify(finalData));

          // Update the last loaded ref to prevent redundant loads
          lastLoadedWeeklyRef.current = {
            month: selectedMonth,
            year: selectedYear,
            municipality: activeMunicipalityTab
          };

          // CRITICAL: Mark as no unsaved changes since we just loaded from Firestore
          setHasUnsavedChanges(false);

          // Verify data loaded correctly
          console.log('✅ Data load completed successfully');
          console.log('📊 State now has', loadedEntriesCount, 'entries across', Object.keys(finalData).length, 'dates');

          // Load form fields if they exist (for backward compatibility)
          const formData = result.data.data || result.data;
          setSelectedBarangay(formData.selectedBarangay || "");
          setSelectedConcernType(formData.selectedConcernType || "");
          setActionTaken(formData.actionTaken || "");
          setRemarks(formData.remarks || "");
          console.log('✅ Loaded weekly report data for:', reportKey);
          console.log('📥 ========== LOAD OPERATION COMPLETED ==========');

          setIsLoadingWeeklyReports(false);
          return;
        } else {
          console.log('⚠️ Found document but no recognizable weekly data structure');
        }
      } else {
        console.log('❌ No data found in Firestore for key:', reportKey);
        console.error('🔍 CRITICAL: Firestore returned no data!');
        console.error('🔍 Query path was:', `commandCenter/weeklyReports/${municipality}/${monthYear}`);
        console.error('🔍 This will trigger empty initialization - any unsaved data will be lost!');

        console.log('ℹ️ No document found for selected month/year/municipality - initializing empty form');
      }

      // If no data anywhere, initialize clean empty structure for current municipality/month/year
      console.log('📝 No data found in Firestore for:', reportKey, '- initializing clean empty structure');

      initializeWeeklyReportData(true);
      firestoreBaselineRef.current = {};
      // Clear form fields if no data found
      setSelectedBarangay("");
      setSelectedConcernType("");
      setActionTaken("");
      setRemarks("");
      setHasUnsavedChanges(false);

      // Update the last loaded ref
      lastLoadedWeeklyRef.current = {
        month: selectedMonth,
        year: selectedYear,
        municipality: activeMunicipalityTab
      };

      console.log('📝 Initialized clean weekly report data for:', reportKey);
    } catch (error) {
      console.error('❌ Error loading weekly report data:', error);
      initializeWeeklyReportData(true);
      firestoreBaselineRef.current = {};
    } finally {
      setIsLoadingWeeklyReports(false);
    }
  };

  // Initialize weekly report data structure for all dates
  const initializeWeeklyReportData = (force = true) => {
    if (!force) {
      const currentEntriesCount = Object.values(weeklyReportData).reduce((sum, entries) =>
        sum + (Array.isArray(entries) ? entries.length : 0), 0
      );

      if (currentEntriesCount > 0) {
        console.warn('⚠️ Skipping initialization - state already has', currentEntriesCount, 'entries!');
        return;
      }
    }

    console.log('🔧 Initializing empty weekly report data structure...');
    const dates = generateDates(selectedMonth, selectedYear);
    const initialData = {};

    dates.forEach(date => {
      initialData[date] = []; // Array to hold multiple entries per date
    });

    console.log('✅ Initialized', Object.keys(initialData).length, 'dates with empty arrays');
    console.log('📋 Sample dates:', Object.keys(initialData).slice(0, 5));
    setWeeklyReportData(initialData);
    weeklyReportDataRef.current = initialData;
    setDataVersion(prev => prev + 1); // Force re-render
  };

  // Update individual date data
  const updateDateData = (date, entryIndex, field, value) => {
    setHasUnsavedChanges(true); // Mark as having unsaved changes
    setWeeklyReportData(prev => {
      const dateEntries = prev[date] || [];
      const updatedEntries = [...dateEntries];

      if (updatedEntries[entryIndex]) {
        updatedEntries[entryIndex] = { ...updatedEntries[entryIndex], [field]: value };
      }

      const nextState = {
        ...prev,
        [date]: updatedEntries
      };
      weeklyReportDataRef.current = nextState;
      return nextState;
    });
  };

  // Add new entry to a date
  const addDateEntry = (date, initialData = {}) => {
    setHasUnsavedChanges(true); // Mark as having unsaved changes
    setWeeklyReportData(prev => {
      const dateEntries = prev[date] || [];
      // Generate truly unique ID using timestamp, random, and entry count
      const uniqueId = `entry-${Date.now()}-${Math.random().toString(36).substring(2, 15)}-${dateEntries.length}`;
      const newEntry = {
        id: uniqueId,
        barangay: "",
        concernType: "",
        week1: "",
        week2: "",
        week3: "",
        week4: "",
        actionTaken: "",
        remarks: "",
        ...initialData // Allow passing initial values
      };

      const nextState = {
        ...prev,
        [date]: [...dateEntries, newEntry]
      };
      weeklyReportDataRef.current = nextState;
      return nextState;
    });
  };

  // Add entry with initial field value (prevents race condition)
  const addDateEntryWithField = (date, field, value) => {
    setHasUnsavedChanges(true);
    setWeeklyReportData(prev => {
      const dateEntries = prev[date] || [];
      let nextState;

      // Check if there's already an entry at index 0
      if (dateEntries.length > 0) {
        // Update existing entry
        const updatedEntries = [...dateEntries];
        updatedEntries[0] = { ...updatedEntries[0], [field]: value };
        nextState = {
          ...prev,
          [date]: updatedEntries
        };
      } else {
        // Create new entry with initial value
        const uniqueId = `entry-${Date.now()}-${Math.random().toString(36).substring(2, 15)}-0`;
        const newEntry = {
          id: uniqueId,
          barangay: "",
          concernType: "",
          week1: "",
          week2: "",
          week3: "",
          week4: "",
          actionTaken: "",
          remarks: "",
          [field]: value // Set the initial field
        };
        nextState = {
          ...prev,
          [date]: [newEntry]
        };
      }
      weeklyReportDataRef.current = nextState;
      return nextState;
    });
  };

  // Remove entry from a date
  const removeDateEntry = (date, entryIndex) => {
    setWeeklyReportData(prev => {
      const dateEntries = prev[date] || [];
      const updatedEntries = dateEntries.filter((_, index) => index !== entryIndex);

      const nextState = {
        ...prev,
        [date]: updatedEntries
      };
      weeklyReportDataRef.current = nextState;
      return nextState;
    });
  };

  // Get data for a specific date (returns array of entries)
  const getDateData = (date) => {
    const data = weeklyReportData[date] || [];
    // Debug logging for data retrieval - only log when there's a mismatch
    if (Object.keys(weeklyReportData).length > 0 && data.length === 0) {
      console.log(`🔍 getDateData Debug - Looking for: "${date}"`);
      console.log('Available keys sample:', Object.keys(weeklyReportData).slice(0, 5));
      console.log('Total available dates:', Object.keys(weeklyReportData).length);
      console.log('Found entries for this date:', data.length);
    }
    return data;
  };

  const parseBarangaySelectionValue = (value) => {
    if (!value) return { name: '', municipality: '' };
    const raw = String(value).trim();

    const parenMatch = raw.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
    if (parenMatch) {
      return {
        name: parenMatch[1].trim(),
        municipality: parenMatch[2].trim()
      };
    }

    const commaParts = raw.split(',').map(p => p.trim()).filter(Boolean);
    if (commaParts.length >= 2) {
      return {
        name: commaParts[0],
        municipality: commaParts.slice(1).join(', ')
      };
    }

    return { name: raw, municipality: '' };
  };

  const normalizeBarangayKey = ({ name, municipality }) => {
    const normalize = (s) => String(s || '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();

    return {
      name: normalize(name),
      municipality: normalize(municipality)
    };
  };

  const getFilteredDateData = (date) => {
    const data = getDateData(date);
    if (!selectedBarangayFilter) return data;

    const selectedParsed = normalizeBarangayKey(parseBarangaySelectionValue(selectedBarangayFilter));

    return data.filter(entry => {
      const entryParsed = normalizeBarangayKey(parseBarangaySelectionValue(entry?.barangay));
      if (!selectedParsed.name) return true;
      if (selectedParsed.municipality) {
        return entryParsed.name === selectedParsed.name && entryParsed.municipality === selectedParsed.municipality;
      }
      return entryParsed.name === selectedParsed.name;
    });
  };

  const getFilteredDateEntriesWithIndex = (date) => {
    const allEntries = getDateData(date);
    const filteredEntries = getFilteredDateData(date);

    if (filteredEntries === allEntries) {
      return allEntries.map((entry, entryIndex) => ({ entry, entryIndex }));
    }

    return allEntries
      .map((entry, entryIndex) => ({ entry, entryIndex }))
      .filter(({ entry }) => filteredEntries.includes(entry));
  };

  // Search filter function
  const matchesSearchTerm = (entry) => {
    if (!searchTerm || searchTerm.trim() === '') return true;

    const searchLower = searchTerm.toLowerCase().trim();

    // Search in barangay, concern type, action taken, and remarks
    const barangayMatch = entry.barangay?.toLowerCase().includes(searchLower);
    const concernMatch = entry.concernType?.toLowerCase().includes(searchLower);
    const actionMatch = entry.actionTaken?.toLowerCase().includes(searchLower);
    const remarksMatch = entry.remarks?.toLowerCase().includes(searchLower);

    return barangayMatch || concernMatch || actionMatch || remarksMatch;
  };

  // Count entries with action taken (after photos) - memoized to prevent lag on typing
  // Only counts entries matching the currently selected month and year
  const actionTakenMemo = useMemo(() => {
    let entryCount = 0;
    let totalAfterPhotosCount = 0;
    const entriesWithActionTaken = [];

    Object.keys(weeklyReportData).forEach(date => {
      // Filter: only include dates that belong to the selected month and year
      if (selectedMonth && selectedYear) {
        const dateMatchesMonthYear =
          date.startsWith(selectedMonth + ' ') &&
          date.endsWith(', ' + selectedYear);
        if (!dateMatchesMonthYear) return;
      }

      const entries = weeklyReportData[date] || [];
      entries.forEach((entry, index) => {
        if (entry.actionTaken && entry.actionTaken.trim() !== '') {
          let afterPhotosInEntry = 0;

          // Check if entry has photos
          if (entry.photos) {
            // New format: rows structure
            if (entry.photos.rows && Array.isArray(entry.photos.rows)) {
              entry.photos.rows.forEach(row => {
                if (row.after && Array.isArray(row.after)) {
                  afterPhotosInEntry += row.after.length;
                }
              });
            }
            // Old format: direct before/after
            else if (entry.photos.after) {
              if (Array.isArray(entry.photos.after)) {
                afterPhotosInEntry += entry.photos.after.length;
              } else if (entry.photos.after) {
                afterPhotosInEntry += 1; // Single photo
              }
            }
          }

          if (afterPhotosInEntry > 0) {
            entryCount++;
            totalAfterPhotosCount += afterPhotosInEntry;
            entriesWithActionTaken.push({ date, entry, entryIndex: index, afterPhotosCount: afterPhotosInEntry });
          }
        }
      });
    });

    return {
      count: totalAfterPhotosCount, // Total after photos count
      entryCount: entryCount, // Number of entries
      entries: entriesWithActionTaken
    };
  }, [weeklyReportData, selectedMonth, selectedYear]);

  const getActionTakenCount = useCallback(() => actionTakenMemo, [actionTakenMemo]);

  const getEntryActionCountValue = (entry, monthIndex, year) => {
    const isAprilToDecember2026OrLater =
      (year === 2026 && monthIndex >= 3) ||
      (year > 2026);
    const isMarchToOctober = monthIndex >= 2 && monthIndex <= 9;

    const countAfterPhotos = () => {
      if (entry.photos?.rows && Array.isArray(entry.photos.rows)) {
        return entry.photos.rows.reduce((sum, row) => {
          if (row.after && Array.isArray(row.after)) {
            return sum + row.after.length;
          }
          return sum;
        }, 0);
      }

      const hasBeforePhoto = entry.photos && entry.photos.before;
      const hasAfterPhoto = entry.photos && entry.photos.after && hasBeforePhoto;
      return hasAfterPhoto ? 1 : 0;
    };

    if (isAprilToDecember2026OrLater) {
      const totalAfterPhotos = countAfterPhotos();
      return totalAfterPhotos > 0 ? totalAfterPhotos : 0;
    }

    if (isMarchToOctober) {
      return entry.actionTaken && entry.actionTaken.trim() !== '' ? 1 : 0;
    }

    const totalAfterPhotos = countAfterPhotos();
    return totalAfterPhotos > 0 ? totalAfterPhotos : 0;
  };

  // Overall % per municipality — same formula as iPatroller Criteria tab
  const getCriteriaOverallPercentage = useCallback(() => {
    if (!activeMunicipalityTab || !selectedMonth || !selectedYear) return 0;

    const WEEKLY_MIN = 98;
    const monthIndex = months.indexOf(selectedMonth);
    const year = parseInt(selectedYear, 10);
    if (monthIndex < 0 || Number.isNaN(year)) return 0;

    const weeklyAttended = [0, 0, 0, 0];

    Object.entries(weeklyReportData).forEach(([dateKey, entries]) => {
      if (!Array.isArray(entries)) return;

      // Filter: only include dates that belong to the selected month and year
      const dateMatchesMonthYear =
        dateKey.startsWith(selectedMonth + ' ') &&
        dateKey.endsWith(', ' + selectedYear);
      if (!dateMatchesMonthYear) return;

      const entryDate = new Date(dateKey);
      if (Number.isNaN(entryDate.getTime())) return;

      // Extra guard: verify month/year match after parsing
      if (entryDate.getMonth() !== monthIndex || entryDate.getFullYear() !== year) return;

      const weekIndex = Math.min(Math.floor((entryDate.getDate() - 1) / 7), 3);
      if (weekIndex < 0) return;

      entries.forEach((entry) => {
        const countValue = getEntryActionCountValue(entry, monthIndex, year);
        if (countValue > 0) {
          weeklyAttended[weekIndex] += countValue;
        }
      });
    });

    const totalAttended = weeklyAttended.reduce((sum, attended) => sum + attended, 0);
    const totalMinimum = WEEKLY_MIN * 4;
    return Math.min(Math.floor((totalAttended / totalMinimum) * 100), 100);
  }, [activeMunicipalityTab, selectedMonth, selectedYear, weeklyReportData, months]);

  // Get filtered search results with date
  const getSearchFilteredEntries = (date) => {
    const dateEntries = getFilteredDateEntriesWithIndex(date);
    if (!searchTerm || searchTerm.trim() === '') return dateEntries;

    return dateEntries.filter(({ entry }) => matchesSearchTerm(entry));
  };

  useEffect(() => {
    if (!selectedBarangayFilter) return;

    const normalizedTab = activeMunicipalityTab
      ? activeMunicipalityTab.toLowerCase().replace(/\s+city$/i, '').trim()
      : null;

    const availableValues = importedBarangays
      .filter(barangay => {
        if (!normalizedTab) return true;
        const normalizedBarangay = barangay.municipality.toLowerCase().replace(/\s+city$/i, '').trim();
        return normalizedBarangay === normalizedTab;
      })
      .map(barangay => `${barangay.name}, ${barangay.municipality}`);

    if (!availableValues.includes(selectedBarangayFilter)) {
      setSelectedBarangayFilter("");
    }
  }, [activeMunicipalityTab, importedBarangays, selectedBarangayFilter]);

  // Validate if entry has all required data (required before photo upload)
  const isEntryIncomplete = (entry) => {
    if (!entry) return true;

    const hasBarangay = entry.barangay && String(entry.barangay).trim() !== '';
    const hasConcernType = entry.concernType && String(entry.concernType).trim() !== '';

    // Handle week data - can be either string or number
    const hasWeekData = (entry.week1 && (typeof entry.week1 === 'number' ? entry.week1 > 0 : String(entry.week1).trim() !== '')) ||
      (entry.week2 && (typeof entry.week2 === 'number' ? entry.week2 > 0 : String(entry.week2).trim() !== '')) ||
      (entry.week3 && (typeof entry.week3 === 'number' ? entry.week3 > 0 : String(entry.week3).trim() !== '')) ||
      (entry.week4 && (typeof entry.week4 === 'number' ? entry.week4 > 0 : String(entry.week4).trim() !== ''));

    const hasActionTaken = entry.actionTaken && String(entry.actionTaken).trim() !== '';

    // Entry is incomplete if ANY required field is missing
    // All fields must be filled: barangay, concern type, at least one week, and action taken
    return !hasBarangay || !hasConcernType || !hasWeekData || !hasActionTaken;
  };

  const isEntryCompleteForViewingHighlight = (entry) => {
    if (isEntryIncomplete(entry)) return false;
    const hasRemarks = entry.remarks && String(entry.remarks).trim() !== '';
    return hasRemarks;
  };

  const entryHasExistingPhotos = (entry) => {
    if (!entry?.photos) return false;
    if (entry.photos.before || entry.photos.after) return true;
    if (entry.photos.rows && Array.isArray(entry.photos.rows)) {
      return entry.photos.rows.some(
        (row) => (row.before?.length > 0) || (row.after?.length > 0)
      );
    }
    return false;
  };

  const isUrlPreview = (preview) =>
    typeof preview === 'string' && (preview.startsWith('http://') || preview.startsWith('https://'));

  const entryNeedsPhotoCompletion = (entry) => {
    if (!entry?.photos) return false;
    const hasRemarks = entry.remarks && String(entry.remarks).trim() !== '';
    if (hasRemarks) return false;

    if (entry.photos.rows && Array.isArray(entry.photos.rows)) {
      return entry.photos.rows.some((row) => !row.after || !row.after.length);
    }

    return !entry.photos.before || !entry.photos.after;
  };

  const canUserEditPhotos = (entry) =>
    isAdmin || (!isReadOnly && (entryNeedsPhotoCompletion(entry) || entryHasExistingPhotos(entry)));

  // Photo upload handlers
  const handleOpenPhotoUpload = (date, entryIndex) => {
    const entry = weeklyReportData[date]?.[entryIndex];

    // Validate that entry has all required data before allowing photo upload
    if (isEntryIncomplete(entry)) {
      showError('Please complete all required fields (Barangay, Concern Type, at least one Week, and Action Taken) before uploading photos.');
      return;
    }

    if (entryHasExistingPhotos(entry) && !canUserEditPhotos(entry)) {
      showError('You do not have permission to edit photos for this entry.');
      return;
    }

    setCurrentPhotoEntry({ date, entryIndex, entry });

    // Initialize photoRows from existing data
    let initialRows = [];

    // Check if entry has rows structure (new format)
    if (entry?.photos?.rows && Array.isArray(entry.photos.rows) && entry.photos.rows.length > 0) {
      // Load existing rows with their photos as previews
      initialRows = entry.photos.rows.map(row => ({
        id: row.rowId,
        beforePhotos: [],
        afterPhotos: [],
        beforePreviews: row.before || [],
        afterPreviews: row.after || []
      }));
    } else {
      // Fallback to old format (single row with before/after)
      const beforeData = entry?.photos?.before;
      const afterData = entry?.photos?.after;

      // Convert to array if it's a string (old format)
      const beforePhotos = Array.isArray(beforeData) ? beforeData : (beforeData ? [beforeData] : []);
      const afterPhotos = Array.isArray(afterData) ? afterData : (afterData ? [afterData] : []);

      initialRows = [{
        id: 1,
        beforePhotos: [],
        afterPhotos: [],
        beforePreviews: beforePhotos,
        afterPreviews: afterPhotos
      }];
    }

    // If no rows exist, create an empty first row
    if (initialRows.length === 0) {
      initialRows = [{
        id: 1,
        beforePhotos: [],
        afterPhotos: [],
        beforePreviews: [],
        afterPreviews: []
      }];
    }

    setPhotoRows(initialRows);
    setShowPhotoUploadDialog(true);
  };

  // Compress image using browser-image-compression library (targets <1MB for Firestore safety)
  const compressImage = async (file, maxSizeMB = 1) => {
    try {
      const originalSizeMB = file.size / 1024 / 1024;
      const options = {
        maxSizeMB,
        maxWidthOrHeight: 1920,
        useWebWorker: true,
        fileType: 'image/jpeg',
        initialQuality: 0.85,
        onProgress: (progress) => {
          console.log(`\uD83D\uDD04 Compressing... \%`);
        },
      };
      const compressed = await imageCompression(file, options);
      console.log(`\u2705 Image compressed: \MB \u2192 \MB`);
      return new File([compressed], file.name, { type: 'image/jpeg', lastModified: Date.now() });
    } catch (err) {
      console.warn('\u26A0\uFE0F browser-image-compression failed, returning original file:', err);
      return file;
    }
  };

  const handleBeforePhotoChange = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
      try {
        const compressedFiles = [];
        const previews = [];

        for (const file of files) {
          const originalSize = (file.size / 1024 / 1024).toFixed(2);
          console.log(`📸 Original before photo size: ${originalSize}MB`);

          // Compress image
          const compressedFile = await compressImage(file, 2);
          compressedFiles.push(compressedFile);

          // Create preview
          const reader = new FileReader();
          const preview = await new Promise((resolve) => {
            reader.onloadend = () => resolve(reader.result);
            reader.readAsDataURL(compressedFile);
          });
          previews.push(preview);

          const compressedSize = (compressedFile.size / 1024 / 1024).toFixed(2);
          if (originalSize > 2) {
            console.log(`✅ Before photo compressed from ${originalSize}MB to ${compressedSize}MB`);
          }
        }

        // NOTE: This function is deprecated - photo handling moved to PhotoCarousel component
        // setBeforePhotos(prev => [...prev, ...compressedFiles]);
        // setBeforePhotoPreviews(prev => [...prev, ...previews]);
        showSuccess(`${files.length} before photo(s) added successfully`);
      } catch (error) {
        console.error('Error compressing before photos:', error);
        showError('Failed to process images. Please try again.');
      }
    }
  };

  const handleAfterPhotoChange = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
      try {
        const compressedFiles = [];
        const previews = [];

        for (const file of files) {
          const originalSize = (file.size / 1024 / 1024).toFixed(2);
          console.log(`📸 Original after photo size: ${originalSize}MB`);

          // Compress image
          const compressedFile = await compressImage(file, 2);
          compressedFiles.push(compressedFile);

          // Create preview
          const reader = new FileReader();
          const preview = await new Promise((resolve) => {
            reader.onloadend = () => resolve(reader.result);
            reader.readAsDataURL(compressedFile);
          });
          previews.push(preview);

          const compressedSize = (compressedFile.size / 1024 / 1024).toFixed(2);
          if (originalSize > 2) {
            console.log(`✅ After photo compressed from ${originalSize}MB to ${compressedSize}MB`);
          }
        }

        // NOTE: This function is deprecated - photo handling moved to PhotoCarousel component
        // setAfterPhotos(prev => [...prev, ...compressedFiles]);
        // setAfterPhotoPreviews(prev => [...prev, ...previews]);
        showSuccess(`${files.length} after photo(s) added successfully`);
      } catch (error) {
        console.error('Error compressing after photos:', error);
        showError('Failed to process images. Please try again.');
      }
    }
  };

  const handleUploadPhotos = async () => {
    if (!currentPhotoEntry) return;

    const isEditingExisting = entryHasExistingPhotos(currentPhotoEntry.entry);
    if (isEditingExisting && !canUserEditPhotos(currentPhotoEntry.entry)) {
      showError('You do not have permission to update photos for this entry.');
      return;
    }

    // Check if remarks are required (when after photos exist)
    const hasAfterPhotos = photoRows.some(row => row.afterPreviews.length > 0 || row.afterPhotos.length > 0);
    const remarks = currentPhotoEntry?.entry?.remarks || '';

    if (hasAfterPhotos && !remarks.trim()) {
      showError('Please add remarks before uploading. Remarks are required when after photos are present.');
      return;
    }

    setIsUploadingPhotos(true);
    try {
      const { date, entryIndex } = currentPhotoEntry;
      const photos = {};
      const uploadTimestamp = new Date().toISOString();

      // Process each row separately to maintain row organization
      let totalNewPhotos = 0;
      photos.rows = [];

      // First, collect existing rows from database
      const existingRows = currentPhotoEntry?.entry?.photos?.rows || [];

      // Get existing before/after photos from old format
      const existingBeforeData = currentPhotoEntry?.entry?.photos?.before;
      const existingBefore = Array.isArray(existingBeforeData) ? existingBeforeData : (existingBeforeData ? [existingBeforeData] : []);
      const existingAfterData = currentPhotoEntry?.entry?.photos?.after;
      const existingAfter = Array.isArray(existingAfterData) ? existingAfterData : (existingAfterData ? [existingAfterData] : []);
      const existingBeforeTimestamps = currentPhotoEntry?.entry?.photos?.beforeUploadedAt || [];
      const existingAfterTimestamps = currentPhotoEntry?.entry?.photos?.afterUploadedAt || [];

      const getKeptTimestamps = (keptUrls, sourceUrls, sourceTimestamps) =>
        keptUrls.map((url) => {
          const idx = sourceUrls.indexOf(url);
          return idx >= 0 && sourceTimestamps[idx] ? sourceTimestamps[idx] : uploadTimestamp;
        });

      for (const row of photoRows) {
        const rowPhotos = {};

        // Check if this row already exists in database
        const existingRow = existingRows.find(r => r.rowId === row.id);

        const sourceBefore = existingRow?.before || (row.id === 1 ? existingBefore : []);
        const sourceBeforeTimestamps = existingRow?.beforeUploadedAt || (row.id === 1 ? existingBeforeTimestamps : []);
        const sourceAfter = existingRow?.after || (row.id === 1 ? existingAfter : []);
        const sourceAfterTimestamps = existingRow?.afterUploadedAt || (row.id === 1 ? existingAfterTimestamps : []);

        const keptBeforeUrls = row.beforePreviews.filter(isUrlPreview);
        const keptAfterUrls = row.afterPreviews.filter(isUrlPreview);

        const newBeforeUrls = [];
        const newBeforeTimestamps = [];
        for (let i = 0; i < row.beforePhotos.length; i++) {
          const result = await cloudinaryUtils.uploadImage(row.beforePhotos[i], {
            folder: `ipatroller/command-center/${activeMunicipalityTab}/${selectedMonth}_${selectedYear}`,
            publicId: `before-${date}-${entryIndex}-row${row.id}-${i}-${Date.now()}`
          });

          if (result.success) {
            newBeforeUrls.push(result.data.url);
            newBeforeTimestamps.push(uploadTimestamp);
            totalNewPhotos++;
          } else {
            throw new Error(`Failed to upload before photo in row ${row.id}`);
          }
        }

        const allBefore = [...keptBeforeUrls, ...newBeforeUrls];
        if (allBefore.length > 0) {
          rowPhotos.before = allBefore;
          rowPhotos.beforeUploadedAt = [
            ...getKeptTimestamps(keptBeforeUrls, sourceBefore, sourceBeforeTimestamps),
            ...newBeforeTimestamps
          ];
        }

        const newAfterUrls = [];
        const newAfterTimestamps = [];
        for (let i = 0; i < row.afterPhotos.length; i++) {
          const result = await cloudinaryUtils.uploadImage(row.afterPhotos[i], {
            folder: `ipatroller/command-center/${activeMunicipalityTab}/${selectedMonth}_${selectedYear}`,
            publicId: `after-${date}-${entryIndex}-row${row.id}-${i}-${Date.now()}`
          });

          if (result.success) {
            newAfterUrls.push(result.data.url);
            newAfterTimestamps.push(uploadTimestamp);
            totalNewPhotos++;
          } else {
            throw new Error(`Failed to upload after photo in row ${row.id}`);
          }
        }

        const allAfter = [...keptAfterUrls, ...newAfterUrls];
        if (allAfter.length > 0) {
          rowPhotos.after = allAfter;
          rowPhotos.afterUploadedAt = [
            ...getKeptTimestamps(keptAfterUrls, sourceAfter, sourceAfterTimestamps),
            ...newAfterTimestamps
          ];
        }

        // Add row photos if there are any photos in this row
        if (Object.keys(rowPhotos).length > 0) {
          photos.rows.push({
            rowId: row.id,
            ...rowPhotos
          });
        }
      }

      // Backward compatibility fields from row 1
      const row1 = photos.rows.find((r) => r.rowId === 1);
      if (row1?.before) {
        photos.before = row1.before;
        photos.beforeUploadedAt = row1.beforeUploadedAt;
      }
      if (row1?.after) {
        photos.after = row1.after;
        photos.afterUploadedAt = row1.afterUploadedAt;
      }

      // Clear any pending debounced remarks timer
      if (remarksDebounceRef.current) {
        clearTimeout(remarksDebounceRef.current);
        remarksDebounceRef.current = null;
      }

      // Update the entry with photo URLs and remarks synchronously
      updateDateData(date, entryIndex, 'remarks', remarks);
      updateDateData(date, entryIndex, 'photos', photos.rows.length > 0 ? photos : null);

      // Auto-save immediately to Firestore so photo uploads persist on browser refresh
      console.log('✅ Photos uploaded successfully. Auto-saving to Firestore...');
      setTimeout(() => {
        handleSaveWeeklyReport(true, true);
      }, 50);

      showSuccess(
        isEditingExisting
          ? 'Photo changes saved to database!'
          : `${totalNewPhotos} photo(s) uploaded and saved successfully to database!`
      );
      setShowPhotoUploadDialog(false);
      setPhotoRows([{ id: 1, beforePhotos: [], afterPhotos: [], beforePreviews: [], afterPreviews: [] }]);
      setCurrentPhotoEntry(null);


    } catch (error) {
      console.error('Error uploading photos:', error);
      showError('Failed to upload photos. Please try again.');
    } finally {
      setIsUploadingPhotos(false);
    }
  };

  const handleViewPhotos = (date, entryIndex) => {
    const entry = weeklyReportData[date]?.[entryIndex];
    if (entry?.photos) {
      setViewingPhotos({
        ...entry.photos,
        barangay: entry.barangay,
        concernType: entry.concernType,
        remarks: entry.remarks
      });
      setShowPhotoViewDialog(true);
    }
  };

  const handleResetPhotos = async (date, entryIndex) => {
    if (!isAdmin) {
      showError('Only administrators can reset photos');
      return;
    }

    const entry = weeklyReportData[date]?.[entryIndex];
    const hasPhotos = entry?.photos?.before || entry?.photos?.after;

    const confirmReset = window.confirm(
      'Are you sure you want to reset the photos for this entry?\n\n' +
      'This will DELETE the photos from Cloudinary and remove the photo links and remarks.\n' +
      'This action cannot be undone.'
    );

    if (confirmReset) {
      let deletionResults = { before: null, after: null };

      // Try to delete photos from Cloudinary
      if (hasPhotos) {
        showInfo('Deleting photos from Cloudinary...');

        if (entry.photos.before) {
          console.log('🗑️ Deleting before photo:', entry.photos.before);
          deletionResults.before = await cloudinaryUtils.deleteResource(entry.photos.before);
        }

        if (entry.photos.after) {
          console.log('🗑️ Deleting after photo:', entry.photos.after);
          deletionResults.after = await cloudinaryUtils.deleteResource(entry.photos.after);
        }
      }

      // Remove photos and remarks from the entry
      updateDateData(date, entryIndex, 'photos', null);
      updateDateData(date, entryIndex, 'remarks', '');

      // Auto-save photo reset immediately to Firestore
      setTimeout(() => {
        handleSaveWeeklyReport(true, true);
      }, 50);

      // Determine success message based on deletion results
      const beforeDeleted = !entry?.photos?.before || deletionResults.before?.success;
      const afterDeleted = !entry?.photos?.after || deletionResults.after?.success;

      if (beforeDeleted && afterDeleted) {
        showSuccess('Photos deleted from Cloudinary and reset successfully.');
      } else if (deletionResults.before?.partialSuccess || deletionResults.after?.partialSuccess) {
        showWarning('Photo links removed. Note: Could not delete from Cloudinary (may require server-side setup). Files remain in cloud storage.');
      } else {
        showSuccess('Photo links and remarks reset successfully.');
      }

      // Add to terminal history
      const newEntry = {
        id: Date.now(),
        command: "photos.reset",
        output: `Admin reset photos and remarks for ${date}, Entry ${entryIndex + 1}. Cloudinary deletion: ${beforeDeleted && afterDeleted ? 'Success' : 'Partial/Failed'}`,
        type: "warning",
        timestamp: new Date()
      };
      setTerminalHistory(prev => [...prev, newEntry]);
    }
  };

  // Clear all weekly report data for active municipality
  const handleClearActiveMunicipalityData = async () => {
    if (isReadOnly) {
      const message = 'View-only access: you do not have permission to clear data.';
      toast.error(message);
      showError(message);
      return;
    }
    if (window.confirm(`Are you sure you want to clear all weekly report data for ${activeMunicipalityTab}? This action cannot be undone.`)) {
      try {
        // Clear local state
        initializeWeeklyReportData();
        setSelectedBarangay("");
        setSelectedConcernType("");
        setActionTaken("");
        setRemarks("");

        // Clear from Firestore
        const monthYear = `${selectedMonth}_${selectedYear}`;
        const municipalityKey = activeMunicipalityTab ? `_${activeMunicipalityTab}` : '';
        const reportKey = `${monthYear}${municipalityKey}`;

        const reportData = {
          month: selectedMonth,
          year: selectedYear,
          municipality: activeMunicipalityTab || "All Municipalities",
          selectedBarangay: "",
          selectedConcernType: "",
          actionTaken: "",
          remarks: "",
          weeklyReportData: {},
          savedAt: new Date().toISOString(),
          clearedAt: new Date().toISOString()
        };

        // Save cleared data to nested structure with quota check
        const saveResult = await saveWithQuotaCheck(
          () => saveWeeklyReportByMunicipality(reportData),
          "Clear Weekly Report Data"
        );
        if (saveResult.success) {
          // Update cache with cleared data
          const cacheKey = `${selectedMonth}-${selectedYear}-${activeMunicipalityTab}`;
          weeklyReportCache.current[cacheKey] = {};
          lastLoadedWeeklyRef.current = { month: selectedMonth, year: selectedYear, municipality: activeMunicipalityTab };

          toast.success(`Weekly report data cleared for ${activeMunicipalityTab}`);
          showSuccess(`Weekly report data cleared for ${activeMunicipalityTab}`);
        } else {
          toast.warning(`Local data cleared, but failed to clear from database: ${saveResult.error}`);
          showError(`Local data cleared, but failed to clear from database: ${saveResult.error}`);
        }

        // Add to terminal history
        const newEntry = {
          id: Date.now(),
          command: "weekly.clear.municipality",
          output: `Cleared weekly report data for ${activeMunicipalityTab}`,
          type: "warning",
          timestamp: new Date()
        };
        setTerminalHistory(prev => [...prev, newEntry]);
      } catch (error) {
        console.error("Error clearing active municipality data:", error);
        toast.error("Error clearing data: " + error.message);
        showError('Error clearing data: ' + error.message);
      }
    }
  };

  // Clear weekly report data for selected municipality
  const handleClearSelectedMunicipalityData = async () => {
    if (isReadOnly) {
      const message = 'View-only access: you do not have permission to clear data.';
      toast.error(message);
      showError(message);
      return;
    }
    if (!selectedClearMunicipality) {
      toast.error("Please select a municipality to clear data for");
      showError('Please select a municipality to clear data for');
      return;
    }

    if (window.confirm(`Are you sure you want to clear all weekly report data for ${selectedClearMunicipality}? This action cannot be undone.`)) {
      try {
        // Clear data from Firestore for the selected municipality
        const monthYear = `${selectedMonth}_${selectedYear}`;
        const municipalityKey = `_${selectedClearMunicipality}`;
        const reportKey = `${monthYear}${municipalityKey}`;

        // Save empty data to Firestore
        const reportData = {
          month: selectedMonth,
          year: selectedYear,
          municipality: selectedClearMunicipality,
          selectedBarangay: "",
          selectedConcernType: "",
          actionTaken: "",
          remarks: "",
          weeklyReportData: {},
          savedAt: new Date().toISOString(),
          clearedAt: new Date().toISOString()
        };

        // Save cleared data to nested structure with quota check
        const saveResult = await saveWithQuotaCheck(
          () => saveWeeklyReportByMunicipality(reportData),
          "Clear Municipality Weekly Report"
        );
        if (saveResult.success) {
          toast.success(`Weekly report data cleared for ${selectedClearMunicipality}`);
          showSuccess(`Weekly report data cleared for ${selectedClearMunicipality}`);

          // If the cleared municipality is the active tab, also clear local data
          if (selectedClearMunicipality === activeMunicipalityTab) {
            initializeWeeklyReportData();
            setSelectedBarangay("");
            setSelectedConcernType("");
            setActionTaken("");
            setRemarks("");
          }

          // Add to terminal history
          const newEntry = {
            id: Date.now(),
            command: "weekly.clear.selected",
            output: `Cleared weekly report data for ${selectedClearMunicipality}`,
            type: "warning",
            timestamp: new Date()
          };
          setTerminalHistory(prev => [...prev, newEntry]);
        } else {
          toast.error("Failed to clear data from database: " + saveResult.error);
          showError('Failed to clear data from database: ' + saveResult.error);
        }
      } catch (error) {
        console.error("Error clearing selected municipality data:", error);
        toast.error("Error clearing selected municipality data");
        showError('Error clearing selected municipality data');
      }
    }
  };

  // Clear all entries (weekly report data for ALL municipalities across ALL months, keep barangays and concern types)
  const handleClearAllData = async () => {
    if (isReadOnly) {
      const message = 'View-only access: you do not have permission to clear data.';
      toast.error(message);
      showError(message);
      return;
    }
    const confirmMessage = `⚠️ DANGER: DELETE ALL WEEKLY REPORTS ⚠️

This will permanently DELETE ALL weekly reports from the database:
• ALL municipalities
• ALL months and years  
• ALL weekly report data

Barangays and concern types will be kept.
This action CANNOT be undone.

Are you absolutely sure you want to proceed?`;

    if (window.confirm(confirmMessage)) {
      // Double confirmation for safety
      const doubleConfirm = window.prompt(
        'Type "DELETE ALL WEEKLY REPORTS" (without quotes) to confirm this destructive action:'
      );

      if (doubleConfirm === 'DELETE ALL WEEKLY REPORTS') {
        try {
          toast.loading('Deleting all weekly reports from database...', { duration: 0, id: 'clear-all-delete' });

          // Use the comprehensive delete function
          const result = await deleteAllWeeklyReports();

          toast.dismiss('clear-all-delete');

          if (result.success) {
            if (result.errors && result.errors.length > 0) {
              toast.warning(`Deleted ${result.deletedCount} documents with ${result.errors.length} errors. Check console for details.`);
              console.warn('❌ Deletion errors:', result.errors);
            } else {
              toast.success(`Successfully deleted all ${result.deletedCount} weekly reports from database`);
              showSuccess(`All weekly reports deleted successfully! Deleted ${result.deletedCount} documents from database. Barangay and concern type options are preserved.`);
            }

            // Clear local state
            initializeWeeklyReportData();
            setSelectedBarangay("");
            setSelectedConcernType("");
            setActionTaken("");
            setRemarks("");

            // Note: Collection view functionality removed - using localStorage now
            // Reload happens automatically through state management

            // Add to terminal history
            const newEntry = {
              id: Date.now(),
              command: "clear.all.data.delete",
              output: `Deleted ${result.deletedCount} weekly reports from all database locations`,
              type: "warning",
              timestamp: new Date()
            };
            setTerminalHistory(prev => [...prev, newEntry]);

          } else {
            toast.error(`Failed to delete weekly reports: ${result.error}`);
            showError(`Failed to delete weekly reports: ${result.error}`);
          }
        } catch (error) {
          toast.dismiss('clear-all-delete');
          console.error('❌ Error in clear all data:', error);
          toast.error('Error deleting weekly reports from database');
          showError('Error deleting weekly reports from database');
        }
      } else {
        toast.info('Clear all data cancelled - confirmation text did not match');
      }
    }
  };

  // Export weekly report data to CSV
  const handleExportWeeklyReport = () => {
    const dates = generateDates(selectedMonth, selectedYear);
    const csvRows = ["DATE,BARANGAY,TYPE OF CONCERN,Week 1,Week 2,Week 3,Week 4,STATUS,REMARKS"];

    dates.forEach(date => {
      const dateEntries = getDateData(date);
      if (dateEntries.length === 0) {
        // Add empty row if no entries for this date
        csvRows.push([
          date,
          "",
          "",
          "0",
          "0",
          "0",
          "0",
          "",
          ""
        ].map(field => `"${field || ''}"`).join(','));
      } else {
        // Add row for each entry
        dateEntries.forEach(entry => {
          csvRows.push([
            date,
            entry.barangay, // This will be "Barangay, Municipality" format
            entry.concernType,
            entry.week1 || '0',
            entry.week2 || '0',
            entry.week3 || '0',
            entry.week4 || '0',
            entry.actionTaken,
            entry.remarks
          ].map(field => `"${field || ''}"`).join(','));
        });
      }
    });

    const csvContent = csvRows.join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `weekly-report-${selectedMonth}-${selectedYear}-${activeMunicipalityTab || 'all'}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);

    toast.success("Weekly report exported successfully");
    showSuccess('Weekly report exported successfully!');
  };

  // Get concern types for a specific municipality
  const getConcernTypesForMunicipality = (municipality) => {
    if (!municipality) return importedConcernTypes;

    // Normalize municipality name for comparison (handle "Balanga" vs "Balanga City")
    const normalizedMunicipality = municipality.toLowerCase().replace(/\s+city$/i, '').trim();

    return importedConcernTypes.filter(type => {
      if (type.municipality === "All Municipalities") return true;
      const normalizedType = type.municipality.toLowerCase().replace(/\s+city$/i, '').trim();
      return normalizedType === normalizedMunicipality;
    });
  };

  // Calculate summary statistics for weekly report per municipality
  const calculateWeeklyReportSummary = (municipality = null) => {
    try {
      const dates = generateDates(selectedMonth, selectedYear);
      let totalEntries = 0;
      let totalWeek1 = 0;
      let totalWeek2 = 0;
      let totalWeek3 = 0;
      let totalWeek4 = 0;
      let totalWeeklySum = 0;
      let uniqueBarangays = new Set();
      let uniqueConcernTypes = new Set();
      let entriesWithAction = 0;
      let entriesWithRemarks = 0;
      let weekStats = { week1: 0, week2: 0, week3: 0, week4: 0 };
      let concernTypeStats = {};
      let barangayStats = {};

      // Check if we have any data
      if (!weeklyReportData || Object.keys(weeklyReportData).length === 0) {
        return {
          totalEntries: 0,
          totalWeek1: 0,
          totalWeek2: 0,
          totalWeek3: 0,
          totalWeek4: 0,
          totalWeeklySum: 0,
          uniqueBarangays: 0,
          uniqueConcernTypes: 0,
          entriesWithAction: 0,
          entriesWithRemarks: 0,
          weekStats: { week1: 0, week2: 0, week3: 0, week4: 0 },
          topConcernTypes: [],
          topBarangays: [],
          completionRate: 0,
          remarksRate: 0,
          municipality: municipality || "All Municipalities"
        };
      }

      // Process all dates and their entries
      dates.forEach(date => {
        const dateEntries = getDateData(date);
        dateEntries.forEach(entry => {
          // Validate entry exists and has required properties
          if (!entry || typeof entry !== 'object') {
            return;
          }

          // Filter by municipality if specified
          if (municipality && entry.barangay) {
            // Handle different barangay formats
            let barangayMunicipality = '';
            if (entry.barangay.includes(', ')) {
              // Format: "Barangay, Municipality"
              barangayMunicipality = entry.barangay.split(', ')[1];
            } else if (entry.barangay.includes(' (')) {
              // Format: "Barangay (Municipality)"
              const match = entry.barangay.match(/\(([^)]+)\)/);
              barangayMunicipality = match ? match[1] : '';
            } else {
              // Try to find municipality from imported barangays (case-insensitive)
              const matchingBarangay = importedBarangays.find(b =>
                b.name.toLowerCase() === entry.barangay.toLowerCase()
              );
              barangayMunicipality = matchingBarangay ? matchingBarangay.municipality : '';
            }

            if (barangayMunicipality !== municipality) {
              return; // Skip this entry if it doesn't match the selected municipality
            }
          }

          totalEntries++;

          // Count weekly values - ensure they are valid numbers
          const week1 = isNaN(parseInt(entry.week1)) ? 0 : parseInt(entry.week1);
          const week2 = isNaN(parseInt(entry.week2)) ? 0 : parseInt(entry.week2);
          const week3 = isNaN(parseInt(entry.week3)) ? 0 : parseInt(entry.week3);
          const week4 = isNaN(parseInt(entry.week4)) ? 0 : parseInt(entry.week4);

          totalWeek1 += week1;
          totalWeek2 += week2;
          totalWeek3 += week3;
          totalWeek4 += week4;
          totalWeeklySum += week1 + week2 + week3 + week4;

          // Track unique values
          if (entry.barangay) {
            uniqueBarangays.add(entry.barangay);
            barangayStats[entry.barangay] = (barangayStats[entry.barangay] || 0) + 1;
          }

          if (entry.concernType) {
            uniqueConcernTypes.add(entry.concernType);
            concernTypeStats[entry.concernType] = (concernTypeStats[entry.concernType] || 0) + 1;
          }

          // Count entries with action taken and remarks
          if (entry.actionTaken && entry.actionTaken.trim()) {
            entriesWithAction++;
          }
          if (entry.remarks && entry.remarks.trim()) {
            entriesWithRemarks++;
          }
        });
      });

      // Calculate week statistics
      weekStats.week1 = totalWeek1;
      weekStats.week2 = totalWeek2;
      weekStats.week3 = totalWeek3;
      weekStats.week4 = totalWeek4;

      // Find top concern types and barangays
      const topConcernTypes = Object.entries(concernTypeStats)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
        .map(([type, count]) => ({ type, count }));

      const topBarangays = Object.entries(barangayStats)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
        .map(([barangay, count]) => ({ barangay, count }));

      return {
        totalEntries,
        totalWeek1,
        totalWeek2,
        totalWeek3,
        totalWeek4,
        totalWeeklySum,
        uniqueBarangays: uniqueBarangays.size,
        uniqueConcernTypes: uniqueConcernTypes.size,
        entriesWithAction,
        entriesWithRemarks,
        weekStats,
        topConcernTypes,
        topBarangays,
        completionRate: totalEntries > 0 ? Math.round((entriesWithAction / totalEntries) * 100) : 0,
        remarksRate: totalEntries > 0 ? Math.round((entriesWithRemarks / totalEntries) * 100) : 0,
        municipality: municipality || "All Municipalities"
      };
    } catch (error) {
      console.error('Error calculating weekly report summary:', error);
      return {
        totalEntries: 0,
        totalWeek1: 0,
        totalWeek2: 0,
        totalWeek3: 0,
        totalWeek4: 0,
        totalWeeklySum: 0,
        uniqueBarangays: 0,
        uniqueConcernTypes: 0,
        entriesWithAction: 0,
        entriesWithRemarks: 0,
        weekStats: { week1: 0, week2: 0, week3: 0, week4: 0 },
        topConcernTypes: [],
        topBarangays: [],
        completionRate: 0,
        remarksRate: 0,
        municipality: municipality || "All Municipalities"
      };
    }
  };

  // Calculate quarterly summary statistics
  const calculateQuarterlySummary = (municipality = null) => {
    try {
      const currentYear = selectedYear;
      const quarters = [
        { name: "Q1", months: ["January", "February", "March"], color: "blue" },
        { name: "Q2", months: ["April", "May", "June"], color: "green" },
        { name: "Q3", months: ["July", "August", "September"], color: "orange" },
        { name: "Q4", months: ["October", "November", "December"], color: "purple" }
      ];

      let totalEntries = 0;
      let totalWeeklySum = 0;
      let uniqueBarangays = new Set();
      let uniqueConcernTypes = new Set();
      let entriesWithAction = 0;
      let entriesWithRemarks = 0;
      let concernTypeStats = {};
      let barangayStats = {};
      let quarterlyStats = {};

      // Initialize quarterly stats
      quarters.forEach(quarter => {
        quarterlyStats[quarter.name] = {
          entries: 0,
          weeklySum: 0,
          barangays: new Set(),
          concernTypes: new Set()
        };
      });

      // Check if we have any data
      if (!weeklyReportData || Object.keys(weeklyReportData).length === 0) {
        return {
          totalEntries: 0,
          totalWeeklySum: 0,
          uniqueBarangays: 0,
          uniqueConcernTypes: 0,
          entriesWithAction: 0,
          entriesWithRemarks: 0,
          quarterlyStats: quarters.map(q => ({
            name: q.name,
            entries: 0,
            weeklySum: 0,
            barangays: 0,
            concernTypes: 0,
            color: q.color
          })),
          topConcernTypes: [],
          topBarangays: [],
          completionRate: 0,
          remarksRate: 0,
          municipality: municipality || "All Municipalities",
          year: currentYear
        };
      }

      // Process data for each quarter
      quarters.forEach(quarter => {
        quarter.months.forEach(month => {
          const dates = generateDates(month, currentYear);
          dates.forEach(date => {
            const dateEntries = getDateData(date);
            dateEntries.forEach(entry => {
              // Validate entry exists and has required properties
              if (!entry || typeof entry !== 'object') {
                return;
              }

              // Filter by municipality if specified
              if (municipality && entry.barangay) {
                let barangayMunicipality = '';
                if (entry.barangay.includes(', ')) {
                  barangayMunicipality = entry.barangay.split(', ')[1];
                } else if (entry.barangay.includes(' (')) {
                  const match = entry.barangay.match(/\(([^)]+)\)/);
                  barangayMunicipality = match ? match[1] : '';
                } else {
                  const matchingBarangay = importedBarangays.find(b =>
                    b.name.toLowerCase() === entry.barangay.toLowerCase()
                  );
                  barangayMunicipality = matchingBarangay ? matchingBarangay.municipality : '';
                }

                if (barangayMunicipality !== municipality) {
                  return;
                }
              }

              totalEntries++;
              quarterlyStats[quarter.name].entries++;

              // Count weekly values
              const week1 = isNaN(parseInt(entry.week1)) ? 0 : parseInt(entry.week1);
              const week2 = isNaN(parseInt(entry.week2)) ? 0 : parseInt(entry.week2);
              const week3 = isNaN(parseInt(entry.week3)) ? 0 : parseInt(entry.week3);
              const week4 = isNaN(parseInt(entry.week4)) ? 0 : parseInt(entry.week4);

              const entryWeeklySum = week1 + week2 + week3 + week4;
              totalWeeklySum += entryWeeklySum;
              quarterlyStats[quarter.name].weeklySum += entryWeeklySum;

              // Track unique values
              if (entry.barangay) {
                uniqueBarangays.add(entry.barangay);
                quarterlyStats[quarter.name].barangays.add(entry.barangay);
                barangayStats[entry.barangay] = (barangayStats[entry.barangay] || 0) + 1;
              }

              if (entry.concernType) {
                uniqueConcernTypes.add(entry.concernType);
                quarterlyStats[quarter.name].concernTypes.add(entry.concernType);
                concernTypeStats[entry.concernType] = (concernTypeStats[entry.concernType] || 0) + 1;
              }

              // Count entries with action taken and remarks
              if (entry.actionTaken && entry.actionTaken.trim()) {
                entriesWithAction++;
              }
              if (entry.remarks && entry.remarks.trim()) {
                entriesWithRemarks++;
              }
            });
          });
        });
      });

      // Convert quarterly stats to final format
      const finalQuarterlyStats = quarters.map(quarter => ({
        name: quarter.name,
        entries: quarterlyStats[quarter.name].entries,
        weeklySum: quarterlyStats[quarter.name].weeklySum,
        barangays: quarterlyStats[quarter.name].barangays.size,
        concernTypes: quarterlyStats[quarter.name].concernTypes.size,
        color: quarter.color,
        months: quarter.months
      }));

      // Find top concern types and barangays
      const topConcernTypes = Object.entries(concernTypeStats)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
        .map(([type, count]) => ({ type, count }));

      const topBarangays = Object.entries(barangayStats)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
        .map(([barangay, count]) => ({ barangay, count }));

      return {
        totalEntries,
        totalWeeklySum,
        uniqueBarangays: uniqueBarangays.size,
        uniqueConcernTypes: uniqueConcernTypes.size,
        entriesWithAction,
        entriesWithRemarks,
        quarterlyStats: finalQuarterlyStats,
        topConcernTypes,
        topBarangays,
        completionRate: totalEntries > 0 ? Math.round((entriesWithAction / totalEntries) * 100) : 0,
        remarksRate: totalEntries > 0 ? Math.round((entriesWithRemarks / totalEntries) * 100) : 0,
        municipality: municipality || "All Municipalities",
        year: currentYear
      };
    } catch (error) {
      console.error('Error calculating quarterly summary:', error);
      return {
        totalEntries: 0,
        totalWeeklySum: 0,
        uniqueBarangays: 0,
        uniqueConcernTypes: 0,
        entriesWithAction: 0,
        entriesWithRemarks: 0,
        quarterlyStats: [],
        topConcernTypes: [],
        topBarangays: [],
        completionRate: 0,
        remarksRate: 0,
        municipality: municipality || "All Municipalities",
        year: selectedYear
      };
    }
  };

  // Handle municipality tab switching
  const handleMunicipalityTabChange = async (municipality) => {
    if (municipality === activeMunicipalityTab) return;

    // If user has unsaved changes in current municipality, auto-save before switching
    if (hasUnsavedChanges && activeMunicipalityTab) {
      console.log(`💾 Auto-saving changes for ${activeMunicipalityTab} before switching to ${municipality}...`);
      await handleSaveWeeklyReport(true, true);
    }

    // Reset weekly report data immediately to prevent flashing/showing old municipality's data
    const dates = generateDates(selectedMonth, selectedYear);
    const initialData = {};
    dates.forEach(date => {
      initialData[date] = [];
    });
    setWeeklyReportData(initialData);
    weeklyReportDataRef.current = initialData;
    firestoreBaselineRef.current = {};
    setHasUnsavedChanges(false);

    setActiveMunicipalityTab(municipality);
    setSelectedReportMunicipality(municipality);
  };

  // Detect month and year from Excel data
  const detectMonthYearFromData = (data) => {
    const monthCounts = {};
    const yearCounts = {};

    data.forEach(row => {
      if (row.date) {
        try {
          const parsedDate = new Date(row.date);
          if (!isNaN(parsedDate.getTime())) {
            const month = parsedDate.toLocaleDateString("en-US", { month: "long" });
            const year = parsedDate.getFullYear().toString();

            monthCounts[month] = (monthCounts[month] || 0) + 1;
            yearCounts[year] = (yearCounts[year] || 0) + 1;
          }
        } catch (error) {
          console.warn('Error parsing date for detection:', row.date);
        }
      }
    });

    // Find the most common month and year
    const mostCommonMonth = Object.keys(monthCounts).reduce((a, b) =>
      monthCounts[a] > monthCounts[b] ? a : b, '');
    const mostCommonYear = Object.keys(yearCounts).reduce((a, b) =>
      yearCounts[a] > yearCounts[b] ? a : b, '');

    return {
      month: mostCommonMonth,
      year: mostCommonYear
    };
  };

  // Close clear options when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showClearOptions && !event.target.closest('.clear-options-container')) {
        setShowClearOptions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showClearOptions]);

  // Load barangays from Firestore
  const loadBarangaysFromFirestore = async () => {
    // Check cache first
    if (barangaysCache.current) {
      console.log('📦 Using cached barangays data');
      setImportedBarangays(barangaysCache.current);
      return;
    }

    setIsLoadingBarangays(true);
    try {
      const result = await getBarangays();
      if (result.success) {
        // Cache the data
        barangaysCache.current = result.data || [];
        setImportedBarangays(result.data || []);
        console.log('✅ Loaded barangays from Firestore:', result.data?.length || 0);
      } else {
        console.error('❌ Failed to load barangays:', result.error);
        toast.error('Failed to load barangays from database');
        showError('Failed to load barangays from database');
      }
    } catch (error) {
      console.error('❌ Error loading barangays:', error);
      toast.error('Error loading barangays from database');
      showError('Error loading barangays from database');
    } finally {
      setIsLoadingBarangays(false);
    }
  };

  // Load concern types from Firestore
  const loadConcernTypesFromFirestore = async () => {
    // Check cache first
    if (concernTypesCache.current) {
      console.log('📦 Using cached concern types data');
      setImportedConcernTypes(concernTypesCache.current);
      return;
    }

    setIsLoadingConcernTypes(true);
    try {
      const result = await getConcernTypes();
      if (result.success) {
        // Cache the data
        concernTypesCache.current = result.data || [];
        setImportedConcernTypes(result.data || []);
        console.log('✅ Loaded concern types from Firestore:', result.data?.length || 0);
      } else {
        console.error('❌ Failed to load concern types:', result.error);
        toast.error('Failed to load concern types from database');
        showError('Failed to load concern types from database');
      }
    } catch (error) {
      console.error('❌ Error loading concern types:', error);
      toast.error('Error loading concern types from database');
      showError('Error loading concern types from database');
    } finally {
      setIsLoadingConcernTypes(false);
    }
  };

  // Get week number for a given date
  const getWeekNumber = (dateString) => {
    const day = parseInt(dateString.split(' ')[1].replace(',', ''));
    if (day <= 7) return 1;
    if (day <= 14) return 2;
    if (day <= 21) return 3;
    return 4;
  };

  // Get week color
  const getWeekColor = (weekNumber) => {
    return weekNumber % 2 === 1 ? 'bg-yellow-50' : 'bg-green-50';
  };

  // Chart data
  const patrolData = {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    datasets: [
      {
        label: 'Active Patrols',
        data: [8, 12, 15, 10, 18, 14, 12],
        backgroundColor: 'rgba(59, 130, 246, 0.5)',
        borderColor: 'rgba(59, 130, 246, 1)',
        borderWidth: 2,
      },
    ],
  };

  const districtData = {
    labels: ['District 1', 'District 2', 'District 3'],
    datasets: [
      {
        data: [45, 38, 42],
        backgroundColor: [
          'rgba(34, 197, 94, 0.8)',
          'rgba(59, 130, 246, 0.8)',
          'rgba(168, 85, 247, 0.8)',
        ],
        borderColor: [
          'rgba(34, 197, 94, 1)',
          'rgba(59, 130, 246, 1)',
          'rgba(168, 85, 247, 1)',
        ],
        borderWidth: 2,
      },
    ],
  };

  const alertTrendData = {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    datasets: [
      {
        label: 'Emergency Alerts',
        data: [12, 19, 8, 15, 22, 18],
        borderColor: 'rgba(239, 68, 68, 1)',
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        tension: 0.4,
      },
      {
        label: 'Resolved',
        data: [10, 16, 7, 13, 20, 16],
        borderColor: 'rgba(34, 197, 94, 1)',
        backgroundColor: 'rgba(34, 197, 94, 0.1)',
        tension: 0.4,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
      },
    },
    scales: {
      y: {
        beginAtZero: true,
      },
    },
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
      },
    },
  };

  const handleTerminalCommand = (e) => {
    e.preventDefault();
    if (!terminalInput.trim()) return;

    const command = terminalInput.trim();
    let output = "";
    let type = "info";

    // Simulate command processing
    switch (command.toLowerCase()) {
      case "help":
        output = "Available commands: status, units, alerts, clear, patrol.active, incidents.pending, system.info, barangays.list, excel.help";
        break;
      case "status":
        output = "Command Center Status: OPERATIONAL\nActive Units: 3\nPending Alerts: 1\nSystem Uptime: 24h 15m";
        break;
      case "units":
        output = `Active Units: ${activeUnits.filter(u => u.status === 'active').length}\nStandby Units: ${activeUnits.filter(u => u.status === 'standby').length}`;
        break;
      case "alerts":
        output = `Emergency Alerts: ${emergencyAlerts.filter(a => a.status === 'pending').length} pending`;
        break;
      case "clear":
        setTerminalHistory([]);
        setTerminalInput("");
        return;
      case "patrol.active":
        output = `Active Patrols: ${activeUnits.filter(u => u.status === 'active').length} units deployed`;
        break;
      case "incidents.pending":
        output = `Pending Incidents: ${emergencyAlerts.filter(a => a.status === 'pending').length} require attention`;
        break;
      case "system.info":
        output = "I-Patroller Command Center v2.1\nFirebase Connected: ✓\nReal-time Updates: ✓\nLast Sync: Just now";
        break;
      case "barangays.list":
        output = `Imported Barangays: ${importedBarangays.length}\nDistricts: ${Object.keys(municipalitiesByDistrict).length}\nMunicipalities: ${Object.values(municipalitiesByDistrict).flat().length}`;
        break;
      case "excel.help":
        output = "Excel Import Commands:\n- Use 'Import Excel' button in Weekly Report section\n- Supported formats: .xlsx, .xls, .csv\n- Required columns: Date, Municipality, Barangay, Concern Type, Week 1-4, Action Taken, Remarks\n- Data automatically imports to the weekly report table";
        break;
      default:
        output = `Command not found: ${command}. Type 'help' for available commands.`;
        type = "error";
    }

    const newEntry = {
      id: Date.now(),
      command,
      output,
      type,
      timestamp: new Date()
    };

    setTerminalHistory(prev => [...prev, newEntry]);
    setTerminalInput("");
  };

  const handleBarangayImport = async () => {
    if (!selectedDistrict || !selectedMunicipality || !barangayData.trim()) {
      toast.error("Please select district, municipality and enter barangay data");
      showError('Please select district, municipality and enter barangay data');
      return;
    }

    setIsImporting(true);

    try {
      // Parse barangay data (assuming comma-separated or line-separated)
      const barangays = barangayData
        .split(/[,\n]/)
        .map(brgy => brgy.trim())
        .filter(brgy => brgy.length > 0);

      const newBarangays = barangays.map((barangay, index) => ({
        id: `${selectedDistrict}-${selectedMunicipality}-${Date.now()}-${index}`,
        name: barangay,
        district: selectedDistrict,
        municipality: selectedMunicipality,
        importedAt: new Date().toISOString()
      }));

      // Update local state
      const updatedBarangays = [...importedBarangays, ...newBarangays];
      setImportedBarangays(updatedBarangays);
      setBarangayData("");

      // Save to Firestore with quota check
      const saveResult = await saveWithQuotaCheck(
        () => saveBarangays(updatedBarangays),
        "Import Barangays"
      );
      if (saveResult.success) {
        toast.success(`Successfully imported ${barangays.length} barangays for ${selectedMunicipality}`);
        showSuccess(`Successfully imported ${barangays.length} barangays for ${selectedMunicipality}`);

        // Add to terminal history
        const newEntry = {
          id: Date.now(),
          command: "barangays.import",
          output: `Imported ${barangays.length} barangays to ${selectedMunicipality}, ${selectedDistrict}`,
          type: "success",
          timestamp: new Date()
        };
        setTerminalHistory(prev => [...prev, newEntry]);
      } else {
        toast.error("Failed to save barangays to database: " + saveResult.error);
        showError('Failed to save barangays to database: ' + saveResult.error);
        // Revert local state if save failed
        setImportedBarangays(importedBarangays);
      }

    } catch (error) {
      toast.error("Error importing barangays: " + error.message);
      showError('Error importing barangays: ' + error.message);
    } finally {
      setIsImporting(false);
    }
  };

  const handleConcernTypeImport = async () => {
    if (!selectedDistrict || !selectedMunicipality || !concernTypeData.trim()) {
      toast.error("Please select district, municipality and enter concern type data");
      showError('Please select district, municipality and enter concern type data');
      return;
    }

    setIsImporting(true);

    try {
      // Parse concern type data (assuming comma-separated or line-separated)
      const concernTypes = concernTypeData
        .split(/[,\n]/)
        .map(type => type.trim())
        .filter(type => type.length > 0);

      const newConcernTypes = concernTypes.map((concernType, index) => ({
        id: `${selectedDistrict}-${selectedMunicipality}-${Date.now()}-${index}`,
        name: concernType,
        district: selectedDistrict,
        municipality: selectedMunicipality,
        importedAt: new Date().toISOString()
      }));

      // Update local state
      const updatedConcernTypes = [...importedConcernTypes, ...newConcernTypes];
      setImportedConcernTypes(updatedConcernTypes);
      setConcernTypeData("");

      // Save to Firestore with quota check
      const saveResult = await saveWithQuotaCheck(
        () => saveConcernTypes(updatedConcernTypes),
        "Import Concern Types"
      );
      if (saveResult.success) {
        toast.success(`Successfully imported ${concernTypes.length} concern types for ${selectedMunicipality}`);
        showSuccess(`Successfully imported ${concernTypes.length} concern types for ${selectedMunicipality}`);

        // Add to terminal history
        const newEntry = {
          id: Date.now(),
          command: "concernTypes.import",
          output: `Imported ${concernTypes.length} concern types to ${selectedMunicipality}, ${selectedDistrict}`,
          type: "success",
          timestamp: new Date()
        };
        setTerminalHistory(prev => [...prev, newEntry]);
      } else {
        toast.error("Failed to save concern types to database: " + saveResult.error);
        showError('Failed to save concern types to database: ' + saveResult.error);
        // Revert local state if save failed
        setImportedConcernTypes(importedConcernTypes);
      }

    } catch (error) {
      toast.error("Error importing concern types: " + error.message);
      showError('Error importing concern types: ' + error.message);
    } finally {
      setIsImporting(false);
    }
  };

  const handleExportBarangays = () => {
    if (importedBarangays.length === 0) {
      toast.error("No barangays to export");
      showError('No barangays to export');
      return;
    }

    const csvContent = [
      "District,Municipality,Barangay,Imported Date",
      ...importedBarangays.map(brgy =>
        `${brgy.district},${brgy.municipality},${brgy.name},${new Date(brgy.importedAt).toLocaleDateString()}`
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `barangays-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);

    toast.success("Barangays exported successfully");
    showSuccess('Barangays exported successfully!');
  };

  const handleBarangaySelection = (barangayId, isChecked) => {
    setSelectedBarangays((prev) => {
      if (isChecked) {
        if (prev.includes(barangayId)) return prev;
        return [...prev, barangayId];
      }
      return prev.filter((id) => id !== barangayId);
    });
  };

  const handleSelectAllBarangays = () => {
    const targetBarangays = getSortedBarangays();
    const targetIds = targetBarangays.map((b) => b.id);

    setSelectedBarangays((prev) => {
      const allSelected = targetIds.length > 0 && targetIds.every((id) => prev.includes(id));
      if (allSelected) {
        return prev.filter((id) => !targetIds.includes(id));
      }
      const merged = new Set([...prev, ...targetIds]);
      return Array.from(merged);
    });
  };

  const handleClearSelectedBarangays = () => {
    setSelectedBarangays([]);
  };

  const handleRemoveSelectedBarangays = async () => {
    if (isReadOnly) {
      const message = 'View-only access: you do not have permission to modify barangays.';
      toast.error(message);
      showError(message);
      return;
    }

    if (selectedBarangays.length === 0) {
      toast.error('No selected barangays to remove');
      showError('No selected barangays to remove');
      return;
    }

    const ok = window.confirm(`Remove ${selectedBarangays.length} selected barangay(s)?`);
    if (!ok) return;

    const remaining = importedBarangays.filter((b) => !selectedBarangays.includes(b.id));
    const previous = importedBarangays;

    setImportedBarangays(remaining);
    setSelectedBarangays([]);

    const saveResult = await saveWithQuotaCheck(
      () => saveBarangays(remaining),
      'Remove Selected Barangays'
    );

    if (saveResult.success) {
      barangaysCache.current = remaining;
      toast.success('Selected barangays removed');
      showSuccess('Selected barangays removed');
    } else {
      setImportedBarangays(previous);
      toast.error('Failed to remove selected barangays: ' + (saveResult.error || 'Unknown error'));
      showError('Failed to remove selected barangays: ' + (saveResult.error || 'Unknown error'));
    }
  };

  const handleEditSelectedBarangays = () => {
    if (isReadOnly) {
      const message = 'View-only access: you do not have permission to edit barangays.';
      toast.error(message);
      showError(message);
      return;
    }

    if (selectedBarangays.length === 0) {
      toast.error('No selected barangays to edit');
      showError('No selected barangays to edit');
      return;
    }

    const first = importedBarangays.find((b) => selectedBarangays.includes(b.id));

    setEditingBarangay({
      isBulkEdit: true,
      selectedIds: [...selectedBarangays],
      name: '',
      district: first?.district || '',
      municipality: first?.municipality || '',
    });
    setIsEditingBarangays(true);
  };

  // Barangay sorting functions
  const handleBarangaySort = (sortBy) => {
    if (barangaySortBy === sortBy) {
      setBarangaySortOrder(barangaySortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setBarangaySortBy(sortBy);
      setBarangaySortOrder('asc');
    }
  };

  const getSortedBarangays = () => {
    // First filter by municipality if filter is set
    let filteredBarangays = importedBarangays;
    if (barangayFilterMunicipality) {
      filteredBarangays = importedBarangays.filter(barangay =>
        barangay.municipality.toLowerCase() === barangayFilterMunicipality.toLowerCase()
      );
    }

    // Then sort the filtered results
    return [...filteredBarangays].sort((a, b) => {
      let aValue, bValue;

      switch (barangaySortBy) {
        case 'name':
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        case 'municipality':
          aValue = a.municipality.toLowerCase();
          bValue = b.municipality.toLowerCase();
          break;
        case 'district':
          aValue = a.district.toLowerCase();
          bValue = b.district.toLowerCase();
          break;
        case 'importedAt':
          aValue = new Date(a.importedAt);
          bValue = new Date(b.importedAt);
          break;
        default:
          return 0;
      }

      if (aValue < bValue) return barangaySortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return barangaySortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  };

  const getUniqueMunicipalities = () => {
    const municipalities = [...new Set(importedBarangays.map(barangay => barangay.municipality))];
    return municipalities.sort();
  };

  // Group barangays by municipality
  const getGroupedBarangays = () => {
    const grouped = {};
    const sortedBarangays = getSortedBarangays();

    sortedBarangays.forEach(barangay => {
      const municipality = barangay.municipality;
      if (!grouped[municipality]) {
        grouped[municipality] = [];
      }
      grouped[municipality].push(barangay);
    });

    return grouped;
  };

  // Toggle municipality expansion
  const toggleMunicipality = (municipality) => {
    const newExpanded = new Set(expandedMunicipalities);
    if (newExpanded.has(municipality)) {
      newExpanded.delete(municipality);
    } else {
      newExpanded.add(municipality);
    }
    setExpandedMunicipalities(newExpanded);
  };

  // Expand all municipalities
  const expandAllMunicipalities = () => {
    const allMunicipalities = getUniqueMunicipalities();
    setExpandedMunicipalities(new Set(allMunicipalities));
  };

  // Collapse all municipalities
  const collapseAllMunicipalities = () => {
    setExpandedMunicipalities(new Set());
  };

  // Auto-expand municipality when filtering
  useEffect(() => {
    if (barangayFilterMunicipality) {
      setExpandedMunicipalities(new Set([barangayFilterMunicipality]));
    }
  }, [barangayFilterMunicipality]);

  // Auto-expand concern type municipality when filtering
  useEffect(() => {
    if (concernTypeFilterMunicipality) {
      setExpandedConcernTypeMunicipalities(new Set([concernTypeFilterMunicipality]));
    }
  }, [concernTypeFilterMunicipality]);

  // Concern types sorting functions
  const handleConcernTypeSort = (sortBy) => {
    if (concernTypeSortBy === sortBy) {
      setConcernTypeSortOrder(concernTypeSortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setConcernTypeSortBy(sortBy);
      setConcernTypeSortOrder('asc');
    }
  };

  const getSortedConcernTypes = () => {
    // First filter by municipality if filter is set or if user is not admin
    let filteredConcernTypes = importedConcernTypes;

    // For non-admin users, automatically filter by their municipality
    if (!isAdmin && userMunicipality) {
      filteredConcernTypes = importedConcernTypes.filter(concernType =>
        concernType.municipality.toLowerCase() === userMunicipality.toLowerCase()
      );
    } else if (concernTypeFilterMunicipality) {
      filteredConcernTypes = importedConcernTypes.filter(concernType =>
        concernType.municipality.toLowerCase() === concernTypeFilterMunicipality.toLowerCase()
      );
    }

    // Then sort the filtered results
    return [...filteredConcernTypes].sort((a, b) => {
      let aValue, bValue;

      switch (concernTypeSortBy) {
        case 'name':
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        case 'municipality':
          aValue = a.municipality.toLowerCase();
          bValue = b.municipality.toLowerCase();
          break;
        case 'district':
          aValue = a.district.toLowerCase();
          bValue = b.district.toLowerCase();
          break;
        case 'importedAt':
          aValue = new Date(a.importedAt);
          bValue = new Date(b.importedAt);
          break;
        default:
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
      }

      if (aValue < bValue) return concernTypeSortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return concernTypeSortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  };

  // Group concern types by municipality
  const getGroupedConcernTypes = () => {
    const grouped = {};
    const sortedConcernTypes = getSortedConcernTypes();

    sortedConcernTypes.forEach(concernType => {
      const municipality = concernType.municipality;
      if (!grouped[municipality]) {
        grouped[municipality] = [];
      }
      grouped[municipality].push(concernType);
    });

    return grouped;
  };

  // Toggle concern type municipality expansion
  const toggleConcernTypeMunicipality = (municipality) => {
    const newExpanded = new Set(expandedConcernTypeMunicipalities);
    if (newExpanded.has(municipality)) {
      newExpanded.delete(municipality);
    } else {
      newExpanded.add(municipality);
    }
    setExpandedConcernTypeMunicipalities(newExpanded);
  };

  // Expand all concern type municipalities
  const expandAllConcernTypeMunicipalities = () => {
    const allMunicipalities = [...new Set(importedConcernTypes.map(type => type.municipality))];
    setExpandedConcernTypeMunicipalities(new Set(allMunicipalities));
  };

  // Collapse all concern type municipalities
  const collapseAllConcernTypeMunicipalities = () => {
    setExpandedConcernTypeMunicipalities(new Set());
  };

  // Concern types selection functions
  const handleConcernTypeSelection = (concernTypeId, isSelected) => {
    if (isSelected) {
      setSelectedConcernTypes([...selectedConcernTypes, concernTypeId]);
    } else {
      setSelectedConcernTypes(selectedConcernTypes.filter(id => id !== concernTypeId));
    }
  };

  const handleSelectAllConcernTypes = () => {
    const allConcernTypeIds = getSortedConcernTypes().map(concernType => concernType.id);
    setSelectedConcernTypes(allConcernTypeIds);
  };

  const handleDeselectAllConcernTypes = () => {
    setSelectedConcernTypes([]);
  };

  // Edit selected concern types
  const handleEditSelectedConcernTypes = () => {
    if (selectedConcernTypes.length === 0) {
      toast.error("No concern types selected");
      showError('No concern types selected');
      return;
    }

    if (selectedConcernTypes.length === 1) {
      // Single edit
      const concernType = importedConcernTypes.find(ct => ct.id === selectedConcernTypes[0]);
      if (concernType) {
        setEditingConcernType({
          ...concernType,
          isBulkEdit: false
        });
        setIsEditingConcernTypes(true);
      }
    } else {
      // Bulk edit - get the first selected concern type's district and municipality as defaults
      const firstConcernType = importedConcernTypes.find(ct => ct.id === selectedConcernTypes[0]);
      const selectedConcernTypeNames = selectedConcernTypes
        .map(id => importedConcernTypes.find(ct => ct.id === id)?.name)
        .filter(name => name)
        .join(', ');

      setEditingConcernType({
        id: 'bulk-edit',
        name: selectedConcernTypeNames,
        district: firstConcernType?.district || Object.keys(municipalitiesByDistrict)[0],
        municipality: firstConcernType?.municipality || '',
        isBulkEdit: true,
        selectedIds: selectedConcernTypes
      });
      setIsEditingConcernTypes(true);
    }
  };

  // Clear selected concern types
  const handleClearSelectedConcernTypes = () => {
    setSelectedConcernTypes([]);
    toast.success("Selection cleared");
    showSuccess('Selection cleared');
  };

  // Save edited concern type(s)
  const handleSaveEditedConcernType = async () => {
    if (isReadOnly) {
      const message = 'View-only access: you do not have permission to modify concern types.';
      toast.error(message);
      showError(message);
      return;
    }
    if (!editingConcernType.name.trim() || !editingConcernType.district || !editingConcernType.municipality) {
      toast.error("Please fill in all required fields");
      showError('Please fill in all required fields');
      return;
    }

    try {
      let updatedConcernTypes = [...importedConcernTypes];

      if (editingConcernType.isBulkEdit) {
        // Bulk edit - parse comma-separated names
        const newNames = editingConcernType.name
          .split(',')
          .map(name => name.trim())
          .filter(name => name.length > 0);

        if (newNames.length !== editingConcernType.selectedIds.length) {
          toast.error(`Please provide exactly ${editingConcernType.selectedIds.length} concern type names (comma-separated)`);
          showError(`Please provide exactly ${editingConcernType.selectedIds.length} concern type names (comma-separated)`);
          return;
        }

        // Update each selected concern type
        editingConcernType.selectedIds.forEach((id, index) => {
          const concernTypeIndex = updatedConcernTypes.findIndex(ct => ct.id === id);
          if (concernTypeIndex !== -1) {
            updatedConcernTypes[concernTypeIndex] = {
              ...updatedConcernTypes[concernTypeIndex],
              name: newNames[index],
              district: editingConcernType.district,
              municipality: editingConcernType.municipality,
              updatedAt: new Date().toISOString()
            };
          }
        });

        toast.success(`Updated ${editingConcernType.selectedIds.length} concern types`);
        showSuccess(`Updated ${editingConcernType.selectedIds.length} concern types`);
      } else {
        // Single edit
        const concernTypeIndex = updatedConcernTypes.findIndex(ct => ct.id === editingConcernType.id);
        if (concernTypeIndex !== -1) {
          updatedConcernTypes[concernTypeIndex] = {
            ...updatedConcernTypes[concernTypeIndex],
            name: editingConcernType.name.trim(),
            district: editingConcernType.district,
            municipality: editingConcernType.municipality,
            updatedAt: new Date().toISOString()
          };
        }

        toast.success("Concern type updated successfully");
        showSuccess('Concern type updated successfully');
      }

      // Update local state
      setImportedConcernTypes(updatedConcernTypes);

      // Save to Firestore
      const saveResult = await saveWithQuotaCheck(
        () => saveConcernTypes(updatedConcernTypes),
        "Update Concern Types"
      );

      if (!saveResult.success) {
        toast.error("Failed to save changes to database: " + saveResult.error);
        showError('Failed to save changes to database: ' + saveResult.error);
        // Revert local state if save failed
        setImportedConcernTypes(importedConcernTypes);
        return;
      }

      // Clear cache to force reload
      concernTypesCache.current = null;

      // Close modal and clear selection
      setIsEditingConcernTypes(false);
      setEditingConcernType(null);
      setSelectedConcernTypes([]);

    } catch (error) {
      toast.error("Error updating concern types: " + error.message);
      showError('Error updating concern types: ' + error.message);
    }
  };

  // Cancel edit modal
  const handleCancelEdit = () => {
    setIsEditingBarangays(false);
    setEditingBarangay(null);
    setIsEditingConcernTypes(false);
    setEditingConcernType(null);
  };

  // Save edited barangay (placeholder - functionality to be implemented)
  const handleSaveEditedBarangay = () => {
    // TODO: Implement save functionality
    toast.info('Save functionality to be implemented');
    handleCancelEdit();
  };

  // Export concern types to CSV
  const handleExportConcernTypesCSV = () => {
    const concernTypesToExport = selectedConcernTypes.length > 0
      ? getSortedConcernTypes().filter(concernType => selectedConcernTypes.includes(concernType.id))
      : getSortedConcernTypes();

    if (concernTypesToExport.length === 0) {
      toast.error("No concern types to export");
      showError('No concern types to export');
      return;
    }

    const csvContent = [
      ['Name', 'Municipality', 'District', 'Imported At'],
      ...concernTypesToExport.map(concernType => [
        concernType.name,
        concernType.municipality,
        concernType.district,
        new Date(concernType.importedAt).toLocaleDateString()
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `concern-types-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success(`Exported ${concernTypesToExport.length} concern types to CSV`);
    showSuccess(`Exported ${concernTypesToExport.length} concern types to CSV`);
  };

  const handleClearConcernTypes = async () => {
    if (isReadOnly) {
      const message = 'View-only access: you do not have permission to modify concern types.';
      toast.error(message);
      showError(message);
      return;
    }

    if (importedConcernTypes.length === 0) {
      toast.error('No concern types to clear');
      showError('No concern types to clear');
      return;
    }

    const ok = window.confirm(`Clear ALL concern types (${importedConcernTypes.length})?`);
    if (!ok) return;

    const previous = importedConcernTypes;
    setImportedConcernTypes([]);
    setSelectedConcernTypes([]);

    const saveResult = await saveWithQuotaCheck(
      () => saveConcernTypes([]),
      'Clear Concern Types'
    );

    if (saveResult.success) {
      concernTypesCache.current = [];
      toast.success('All concern types cleared');
      showSuccess('All concern types cleared');
    } else {
      setImportedConcernTypes(previous);
      toast.error('Failed to clear concern types: ' + (saveResult.error || 'Unknown error'));
      showError('Failed to clear concern types: ' + (saveResult.error || 'Unknown error'));
    }
  };

  const handleClearBarangays = async () => {
    if (isReadOnly) {
      const message = 'View-only access: you do not have permission to modify barangays.';
      toast.error(message);
      showError(message);
      return;
    }
    if (importedBarangays.length === 0) {
      toast.error("No barangays to clear");
      showError('No barangays to clear');
      return;
    }

    const ok = window.confirm(`Clear ALL barangays (${importedBarangays.length})?`);
    if (!ok) return;

    const previous = importedBarangays;
    setImportedBarangays([]);
    setSelectedBarangays([]);

    const saveResult = await saveWithQuotaCheck(
      () => saveBarangays([]),
      'Clear Barangays'
    );

    if (saveResult.success) {
      barangaysCache.current = [];
      toast.success('All barangays cleared');
      showSuccess('All barangays cleared');
    } else {
      setImportedBarangays(previous);
      toast.error('Failed to clear barangays: ' + (saveResult.error || 'Unknown error'));
      showError('Failed to clear barangays: ' + (saveResult.error || 'Unknown error'));
    }
  };

  // Bulk delete ALL weekly reports from ALL locations in Firestore
  const handleDeleteAllWeeklyReports = async () => {
    if (isReadOnly) {
      const message = 'View-only access: you do not have permission to delete weekly reports.';
      toast.error(message);
      showError(message);
      return;
    }
    const confirmMessage = `⚠️ DANGER: DELETE ALL WEEKLY REPORTS ⚠️

This will permanently delete ALL weekly reports from:
• weeklyReports collection
• commandCenter legacy documents (weeklyReports_*)
• Any other weekly report documents in the database

This action affects ALL municipalities, ALL months, and ALL years.
This action CANNOT be undone.

Are you absolutely sure you want to proceed?`;

    if (window.confirm(confirmMessage)) {
      // Double confirmation for safety
      const doubleConfirm = window.prompt(
        'Type "DELETE ALL WEEKLY REPORTS" (without quotes) to confirm this destructive action:'
      );

      if (doubleConfirm === 'DELETE ALL WEEKLY REPORTS') {
        try {
          toast.loading('Deleting all weekly reports...', { duration: 0, id: 'bulk-delete' });

          const result = await deleteAllWeeklyReports();

          toast.dismiss('bulk-delete');

          if (result.success) {
            if (result.errors && result.errors.length > 0) {
              toast.warning(`Deleted ${result.deletedCount} documents with ${result.errors.length} errors. Check console for details.`);
              console.warn('❌ Deletion errors:', result.errors);
            } else {
              toast.success(`Successfully deleted all ${result.deletedCount} weekly reports`);
            }

            // Clear local state
            initializeWeeklyReportData();
            setSelectedBarangay("");
            setSelectedConcernType("");
            setActionTaken("");
            setRemarks("");

            // Data will update automatically through state management
            loadWeeklyReportData(); // Reload current view

            // Add to terminal history
            const newEntry = {
              id: Date.now(),
              command: "bulk.delete.weekly.reports",
              output: `Deleted ${result.deletedCount} weekly reports from all locations`,
              type: "warning",
              timestamp: new Date()
            };
            setTerminalHistory(prev => [...prev, newEntry]);

          } else {
            toast.error(`Failed to delete weekly reports: ${result.error}`);
          }
        } catch (error) {
          toast.dismiss('bulk-delete');
          console.error('❌ Error in bulk delete:', error);
          toast.error('Error deleting weekly reports');
        }
      } else {
        toast.info('Bulk deletion cancelled - confirmation text did not match');
      }
    }
  };

  // Save weekly report data to Firestore
  const handleSaveWeeklyReport = async (skipReload = false, isSilent = false) => {
    if (isReadOnly) {
      const message = 'View-only access: you do not have permission to save weekly reports.';
      toast.error(message);
      showError(message);
      return;
    }

    if (!isSilent && !skipReload) {
      setIsLoadingWeeklyReports(true);
    }
    setHasUnsavedChanges(false);
    lastSaveTime.current = Date.now();

    try {
      // Get LATEST state value directly from ref or state
      const latestWeeklyReportData = weeklyReportDataRef.current && Object.keys(weeklyReportDataRef.current).length > 0
        ? weeklyReportDataRef.current
        : weeklyReportData;

      console.log('💾 ========== SAVE OPERATION STARTED ==========');
      console.log('📊 Current weeklyReportData state:', latestWeeklyReportData);
      console.log('📊 Keys in weeklyReportData:', latestWeeklyReportData ? Object.keys(latestWeeklyReportData) : 'null');
      console.log('📊 State method used:', latestWeeklyReportData === weeklyReportDataRef.current ? 'ref' : 'callback');

      // Check if we have data to save
      if (!latestWeeklyReportData || Object.keys(latestWeeklyReportData).length === 0) {
        console.error('❌ No data structure found');
        console.error('State snapshot:', { latestWeeklyReportData, ref: weeklyReportDataRef.current });
        showError('No data to save. Please add entries first.');
        setIsLoadingWeeklyReports(false);
        return;
      }

      // ── DIFF: Only save dates that are new or changed vs the Firestore baseline ──
      const baseline = firestoreBaselineRef.current || {};
      const changedDates = {};
      Object.entries(latestWeeklyReportData).forEach(([date, entries]) => {
        const baselineEntries = baseline[date];
        const baselineStr = JSON.stringify(baselineEntries ?? []);
        const currentStr = JSON.stringify(Array.isArray(entries) ? entries : []);
        if (currentStr !== baselineStr) {
          changedDates[date] = entries;
        }
      });

      const totalEntries = Object.values(changedDates).reduce((sum, entries) =>
        sum + (Array.isArray(entries) ? entries.length : 0), 0
      );

      // Count total new/changed entries
      const newEntryCount = Object.values(changedDates).reduce((sum, entries) =>
        sum + (Array.isArray(entries) ? entries.length : 0), 0
      );
      const changedDateCount = Object.keys(changedDates).length;

      console.log('📊 Changed dates (new/modified):', changedDateCount);
      console.log('📊 New/changed entries to save:', newEntryCount);
      console.log('📊 Changed dates detail:', Object.entries(changedDates)
        .map(([date, entries]) => `${date}: ${Array.isArray(entries) ? entries.length : 0} entries`)
      );

      // Nothing changed — skip Firestore write
      if (changedDateCount === 0) {
        console.log('ℹ️ No new or changed entries — nothing to save.');
        if (!isSilent) showInfo('No new changes to save. All entries are already saved.');
        setIsLoadingWeeklyReports(false);
        return;
      }

      const monthYear = `${selectedMonth}_${selectedYear}`;
      const municipalityKey = selectedReportMunicipality ? `_${selectedReportMunicipality}` : '';
      const reportKey = `${monthYear}${municipalityKey}`;

      console.log('💾 Preparing to save (NEW/CHANGED ONLY):', {
        monthYear,
        municipality: activeMunicipalityTab,
        changedDateCount,
        newEntryCount
      });

      // Sanitize — only changed dates
      const sanitizedWeeklyReportData = Object.keys(changedDates).reduce((acc, key) => {
        if (key && key.trim().length > 0) {
          acc[key] = changedDates[key];
        }
        return acc;
      }, {});

      // Merge changed dates into the full current state for the Firestore payload
      // (Firestore merge:true will only update these specific date fields)
      const finalWeeklyReportData = sanitizedWeeklyReportData;

      // NO localStorage - Save ONLY to Firestore for live sync across all devices

      const reportData = {
        selectedMonth,
        selectedYear,
        activeMunicipalityTab: activeMunicipalityTab, // CRITICAL: Use activeMunicipalityTab directly, not selectedReportMunicipality
        selectedBarangay,
        selectedConcernType,
        actionTaken,
        remarks,
        weeklyReportData: finalWeeklyReportData,
        fullWeeklyReportData: latestWeeklyReportData,
        savedAt: new Date().toISOString(),
        savedBy: user?.email || 'unknown',
        dataVersion: '2.0' // Mark this as new format
      };

      // CRITICAL: Verify municipality is set before saving
      if (!activeMunicipalityTab || activeMunicipalityTab === '') {
        console.error('❌ Cannot save: activeMunicipalityTab is empty!');
        showError('Cannot save: Municipality not set. Please refresh the page.');
        setIsLoadingWeeklyReports(false);
        return;
      }

      // DEBUG: Log EXACTLY what we're about to save
      console.log('💾 ========== ABOUT TO SAVE TO FIRESTORE ==========');
      console.log('📍 Firestore Path:', `commandCenter/weeklyReports/${activeMunicipalityTab}/${monthYear}`);
      console.log('📦 Report Data:', {
        selectedMonth: reportData.selectedMonth,
        selectedYear: reportData.selectedYear,
        municipality: reportData.activeMunicipalityTab,
        totalEntries: Object.values(finalWeeklyReportData).reduce((sum, entries) =>
          sum + (Array.isArray(entries) ? entries.length : 0), 0
        ),
        totalDates: Object.keys(finalWeeklyReportData).length,
        sampleDates: Object.keys(finalWeeklyReportData).slice(0, 3),
        sampleData: Object.entries(finalWeeklyReportData)
          .filter(([_, entries]) => Array.isArray(entries) && entries.length > 0)
          .slice(0, 2)
          .map(([date, entries]) => ({
            date,
            entries: entries.map(e => ({
              barangay: e.barangay,
              concernType: e.concernType,
              hasPhotos: !!e.photos
            }))
          }))
      });

      // Save to Firestore
      let nestedSaveResult = { success: false };
      if (activeMunicipalityTab) {
        try {
          console.log('🔄 Calling saveWeeklyReportByMunicipality...');
          nestedSaveResult = await saveWithQuotaCheck(
            () => saveWeeklyReportByMunicipality(reportData),
            "Save Weekly Report"
          );

          console.log('✅ Save result:', nestedSaveResult);

          if (!nestedSaveResult.success) {
            console.error('❌ Failed to save:', nestedSaveResult.error);
          }
        } catch (error) {
          console.error('❌ Error saving:', error);
          nestedSaveResult = { success: false, error };
        }
      } else {
        console.error('❌ No activeMunicipalityTab - cannot save!');
      }

      if (nestedSaveResult.success) {
        const entriesCount = Object.values(finalWeeklyReportData).reduce((sum, entries) =>
          sum + (Array.isArray(entries) ? entries.length : 0), 0
        );

        console.log('✅ Save successful! Saved', entriesCount, 'entries to Firestore');
        console.log('📍 Saved to:', `commandCenter/weeklyReports/${activeMunicipalityTab}/${monthYear}`);
        console.log('🔑 IMPORTANT: On refresh, data will load from this EXACT path!');
        console.log('🔑 Municipality:', activeMunicipalityTab);
        console.log('🔑 Month:', selectedMonth);
        console.log('🔑 Year:', selectedYear);

        const savedEntryCount = Object.values(finalWeeklyReportData).reduce((sum, entries) =>
          sum + (Array.isArray(entries) ? entries.length : 0), 0
        );
        showSuccess(`Weekly report saved successfully! ${savedEntryCount} new/updated entries saved to ${activeMunicipalityTab}`);

        // Update baseline so future saves only diff against the newly saved state
        Object.entries(finalWeeklyReportData).forEach(([date, entries]) => {
          firestoreBaselineRef.current[date] = JSON.parse(JSON.stringify(entries));
        });

        // Update last loaded ref so next page load will find this data
        lastLoadedWeeklyRef.current = {
          month: selectedMonth,
          year: selectedYear,
          municipality: activeMunicipalityTab
        };

        // Mark as no unsaved changes
        setHasUnsavedChanges(false);

        // Action Taken counts changed — refresh the Top Performers ranks
        setRankRefreshKey((k) => k + 1);

        // Clear memory data
        const monthKey = selectedMonth.toLowerCase();
        if (allMonthsData[monthKey]) {
          const updatedAllMonthsData = { ...allMonthsData };
          delete updatedAllMonthsData[monthKey];
          setAllMonthsData(updatedAllMonthsData);
        }

        // Add to terminal history
        const newEntry = {
          id: Date.now(),
          command: "weekly.save",
          output: `Weekly report saved for ${selectedMonth} ${selectedYear} - ${activeMunicipalityTab}`,
          type: "success",
          timestamp: new Date()
        };
        setTerminalHistory(prev => [...prev, newEntry]);

        // NO AUTO-RELOAD - Keep the data visible in the UI
        // User can manually refresh if needed
        console.log('✅ Data saved successfully. Keeping current data visible in UI.');

      } else {
        const errorMessage = nestedSaveResult.error?.message || nestedSaveResult.error || 'Unknown error';
        showError(`Failed to save weekly report: ${errorMessage}`);
      }
    } catch (error) {
      console.error("Error saving weekly report:", error);
      showError(`Error saving weekly report: ${error.message || error}`);
    } finally {
      setIsLoadingWeeklyReports(false);
    }
  };
  // Handle Excel file selection and import
  const handleExcelFileSelect = async (event) => {
    if (isReadOnly) {
      const message = 'View-only access: you do not have permission to import Excel files.';
      toast.error(message);
      showError(message);
      return;
    }
    const file = event.target.files?.[0];
    if (!file) return;

    setIsImportingExcel(true);
    setExcelFile(file);

    try {
      const reader = new FileReader();

      reader.onload = async (e) => {
        try {
          const data = new Uint8Array(e.target.result);
          const workbook = XLSX.read(data, { type: 'array' });

          if (importAllMonths) {
            // Import all months mode
            setIsImportingAllMonths(true);
            const importedData = {};

            // Process each sheet as a month
            workbook.SheetNames.forEach(sheetName => {
              const worksheet = workbook.Sheets[sheetName];
              const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

              // Skip empty sheets
              if (jsonData.length < 2) return;

              // Parse the sheet data
              const monthKey = sheetName.toLowerCase().trim();
              const entries = [];

              // Assuming first row is headers
              const headers = jsonData[0];
              for (let i = 1; i < jsonData.length; i++) {
                const row = jsonData[i];
                if (!row || row.length === 0) continue;

                const entry = {};
                headers.forEach((header, index) => {
                  const headerStr = String(header).toLowerCase().trim();
                  const value = row[index];

                  // Map common column names
                  if (headerStr.includes('date')) {
                    entry.date = parseExcelDateToKey(value) || value;
                  } else if (headerStr.includes('barangay')) {
                    entry.barangay = value;
                  } else if (headerStr.includes('concern') || headerStr.includes('type')) {
                    entry.concernType = value;
                  } else if (headerStr.includes('action')) {
                    entry.actionTaken = value;
                  } else if (headerStr.includes('remark')) {
                    entry.remarks = value;
                  } else if (headerStr.includes('municipal')) {
                    entry.municipality = value;
                  }
                });

                if (entry.date) {
                  entries.push(entry);
                }
              }

              if (entries.length > 0) {
                importedData[monthKey] = entries;
              }
            });

            setAllMonthsData(importedData);
            setIsImportingAllMonths(false);
            toast.success(`Imported ${Object.keys(importedData).length} months from Excel. Click "Save All Months" to save to database.`);

          } else {
            // Import single month mode (current month)
            const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
            const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });

            if (jsonData.length < 2) {
              toast.error('Excel file is empty or has no data');
              return;
            }

            const headers = jsonData[0];
            const entries = [];

            for (let i = 1; i < jsonData.length; i++) {
              const row = jsonData[i];
              if (!row || row.length === 0) continue;

              const entry = {};
              headers.forEach((header, index) => {
                const headerStr = String(header).toLowerCase().trim();
                const value = row[index];

                if (headerStr.includes('date')) {
                  entry.date = parseExcelDateToKey(value) || value;
                } else if (headerStr.includes('barangay')) {
                  entry.barangay = value;
                } else if (headerStr.includes('concern') || headerStr.includes('type')) {
                  entry.concernType = value;
                } else if (headerStr.includes('action')) {
                  entry.actionTaken = value;
                } else if (headerStr.includes('remark')) {
                  entry.remarks = value;
                } else if (headerStr.includes('municipal')) {
                  entry.municipality = value;
                }
              });

              if (entry.date) {
                entries.push(entry);
              }
            }

            // Group entries by date and add to weeklyReportData
            const newWeeklyData = { ...weeklyReportData };
            entries.forEach(entry => {
              if (!newWeeklyData[entry.date]) {
                newWeeklyData[entry.date] = [];
              }
              newWeeklyData[entry.date].push({
                id: Date.now() + Math.random(),
                barangay: entry.barangay || '',
                concernType: entry.concernType || '',
                actionTaken: entry.actionTaken || '',
                remarks: entry.remarks || '',
                municipality: entry.municipality || activeMunicipalityTab
              });
            });

            setWeeklyReportData(newWeeklyData);
            toast.success(`Imported ${entries.length} entries from Excel for ${selectedMonth}`);
          }

        } catch (error) {
          console.error('Error parsing Excel file:', error);
          toast.error('Error parsing Excel file: ' + error.message);
        } finally {
          setIsImportingExcel(false);
          // Reset file input
          event.target.value = '';
        }
      };

      reader.onerror = () => {
        toast.error('Error reading Excel file');
        setIsImportingExcel(false);
        event.target.value = '';
      };

      reader.readAsArrayBuffer(file);

    } catch (error) {
      console.error('Error importing Excel:', error);
      toast.error('Error importing Excel file');
      setIsImportingExcel(false);
      event.target.value = '';
    }
  };

  // Save all imported months (from local storage import) to Firestore
  const handleSaveAllMonths = async () => {
    if (isReadOnly) {
      const message = 'View-only access: you do not have permission to save imported months.';
      toast.error(message);
      showError(message);
      return;
    }
    try {
      const monthKeys = Object.keys(allMonthsData || {});
      if (!monthKeys.length) {
        toast.error("No months data to save");
        showError('No months data to save');
        return;
      }

      setIsSavingAllMonths(true);
      setSaveAllProgress({ current: 0, total: monthKeys.length });

      for (let i = 0; i < monthKeys.length; i++) {
        const monthKeyLower = monthKeys[i];
        const monthEntries = allMonthsData[monthKeyLower] || [];
        if (!monthEntries.length) continue;

        // Derive displayed month name (capitalize first letter)
        const displayMonth = monthKeyLower.charAt(0).toUpperCase() + monthKeyLower.slice(1);

        // Derive year from first entry date like "January 5, 2025"
        let derivedYear = selectedYear;
        try {
          const sampleDate = monthEntries.find(e => e && e.date)?.date;
          if (sampleDate) {
            const yearMatch = /\b(20\d{2}|19\d{2})\b/.exec(String(sampleDate));
            if (yearMatch) derivedYear = yearMatch[1];
          }
        } catch (_) { }

        // Convert entries into weeklyReportData shape: { [dateKey]: [rows] }
        const aggregated = {};
        monthEntries.forEach((entry) => {
          if (!entry || !entry.date) return;
          const dateKey = entry.date;
          if (!aggregated[dateKey]) aggregated[dateKey] = [];
          aggregated[dateKey].push(entry);
        });

        // Group entries by municipality and save per municipality
        const municipalityToEntries = {};
        monthEntries.forEach((entry) => {
          const muni = entry?.municipality || 'All';
          if (!municipalityToEntries[muni]) municipalityToEntries[muni] = [];
          municipalityToEntries[muni].push(entry);
        });

        const municipalities = Object.keys(municipalityToEntries);
        for (let m = 0; m < municipalities.length; m++) {
          const municipality = municipalities[m];

          // Aggregate per municipality into weeklyReportData shape
          const muniAggregated = {};
          municipalityToEntries[municipality].forEach((entry) => {
            if (!entry || !entry.date) return;
            const dateKey = entry.date;
            if (!muniAggregated[dateKey]) muniAggregated[dateKey] = [];
            muniAggregated[dateKey].push(entry);
          });

          const reportData = {
            selectedMonth: displayMonth,
            selectedYear: derivedYear,
            activeMunicipalityTab: municipality,
            selectedBarangay: '',
            selectedConcernType: '',
            actionTaken: '',
            remarks: '',
            weeklyReportData: muniAggregated,
            savedAt: new Date().toISOString()
          };

          const reportKey = `${displayMonth}_${derivedYear}`;

          try {
            // Only save to nested structure with quota check
            const muniSaveResult = await saveWithQuotaCheck(
              () => saveWeeklyReportByMunicipality(reportData),
              "Save Weekly Report"
            );
            if (muniSaveResult.success) {
              toast.success(`Saved ${displayMonth} ${derivedYear} - ${municipality}`);
            } else {
              const msg = `byMunicipality: ${muniSaveResult.error || 'failed'}`;
              toast.warning(`Partial save for ${displayMonth} ${derivedYear} - ${municipality} (${msg})`);
            }
          } catch (err) {
            console.error('Error saving month by municipality', displayMonth, derivedYear, municipality, err);
            toast.error(`Error saving ${displayMonth} ${derivedYear} - ${municipality}`);
          }
        }

        setSaveAllProgress({ current: i + 1, total: monthKeys.length });
      }

      // After batch save, clear memory cache
      setAllMonthsData({});
      toast.success('Finished saving all imported months');
    } finally {
      setIsSavingAllMonths(false);
    }
  };

  return (
    <Layout onNavigate={onNavigate} currentPage={currentPage} onLogout={onLogout} onShowHelp={() => setShowCommandCenterHelp(true)}>
      <div className="flex h-full flex-col overflow-hidden">
        <PageHeader
          icon={Command}
          className="max-md:[&>div>div:first-child]:flex-row max-md:[&>div>div:first-child]:items-center max-md:[&>div>div:first-child]:justify-between max-md:[&>div>div:first-child]:gap-2 max-md:[&>div>div:nth-child(2)]:mt-2.5 max-md:[&_h1]:text-lg max-md:[&_h1]:leading-tight"
          eyebrow={
            <span className="hidden md:contents">
              <ToneBadge tone="blue" icon={Shield}>Command Center</ToneBadge>
              <span className="text-xs text-muted-foreground">{selectedMonth} {selectedYear}</span>
            </span>
          }
          title={
            <>
              Command Center
              {/* Phones: month and municipality right under the title */}
              <span className="mt-0.5 block truncate text-[13px] font-medium tracking-normal text-muted-foreground md:hidden">
                {selectedMonth} {selectedYear}
                {(activeMunicipalityTab || userMunicipality) && <> · <span className="text-slate-700">{activeMunicipalityTab || userMunicipality}</span></>}
                {(() => {
                  const rankInfo = activeMunicipalityTab ? getMunicipalityRank(municipalityRanks, activeMunicipalityTab) : null;
                  return rankInfo ? <> · <span className="text-amber-700">Rank #{rankInfo.rank}</span></> : null;
                })()}
              </span>
            </>
          }
          description={<span className="hidden sm:inline">{`${selectedMonth} ${selectedYear} • Command Center Dashboard`}</span>}
          actions={
            <>
              {/* Phones: one "more" menu instead of a row of buttons */}
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon" className="size-10 shrink-0 rounded-full md:hidden" aria-label="More options" title="More options">
                    <MoreHorizontal className="size-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  {(activeMunicipalityTab || userMunicipality) && (
                    <DropdownMenuLabel className="truncate text-xs text-muted-foreground">
                      {activeMunicipalityTab || userMunicipality} · {getConcernTypesForMunicipality(activeMunicipalityTab || userMunicipality).length} concern types
                    </DropdownMenuLabel>
                  )}
                  {activeTab === 'weekly-report' && (
                    <DropdownMenuItem
                      className="min-h-10"
                      disabled={isLoadingWeeklyReports || !selectedMonth || !selectedYear || !activeMunicipalityTab}
                      onSelect={() => handleSaveWeeklyReport(false)}
                    >
                      <Save />
                      Save data now
                    </DropdownMenuItem>
                  )}
                  {(isAdmin || isReadOnly || isCommandUser) && (
                    <DropdownMenuItem className="min-h-10" onSelect={() => setShowActionTakenModal(true)}>
                      <CheckCircle className="text-emerald-600" />
                      Action taken list ({getActionTakenCount().count})
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem className="min-h-10" onSelect={() => setShowCommandCenterHelp(true)}>
                    <HelpCircle />
                    Help &amp; guide
                  </DropdownMenuItem>
                  {isAdmin && activeTab === 'weekly-report' && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuLabel className="text-xs text-muted-foreground">Data tools</DropdownMenuLabel>
                      <DropdownMenuItem
                        className="min-h-10"
                        disabled={isImportingExcel || isImportingAllMonths}
                        onSelect={() => document.getElementById('excel-file-input')?.click()}
                      >
                        <FileSpreadsheet className="text-emerald-600" />
                        {importAllMonths ? 'Import all months (Excel)' : 'Import Excel'}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="min-h-10"
                        role="menuitemcheckbox"
                        aria-checked={importAllMonths}
                        onSelect={(e) => { e.preventDefault(); setImportAllMonths(!importAllMonths); }}
                      >
                        <span className={cn("flex size-4 shrink-0 items-center justify-center rounded border", importAllMonths ? "border-primary bg-primary" : "border-slate-300 bg-white")}>
                          {importAllMonths && <Check className="size-3 text-white" strokeWidth={3} />}
                        </span>
                        Import all months at once
                      </DropdownMenuItem>
                      <DropdownMenuItem className="min-h-10" disabled={isDuplicatingJan} onSelect={() => setShowDuplicateJanModal(true)}>
                        <Copy />
                        Duplicate month…
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="min-h-10"
                        disabled={isSavingAllMonths || !Object.keys(allMonthsData || {}).length}
                        onSelect={handleSaveAllMonths}
                      >
                        {isSavingAllMonths ? <Loader2 className="animate-spin" /> : <Save />}
                        {isSavingAllMonths
                          ? `Saving ${saveAllProgress.current}/${saveAllProgress.total}`
                          : `Save all imported months (${Object.keys(allMonthsData || {}).length})`}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem className="min-h-10" variant="destructive" onSelect={() => setShowClearModal(true)}>
                        <AlertTriangle />
                        Clear data…
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
              {(activeMunicipalityTab || userMunicipality) && (
                <div className="hidden h-9 min-w-0 max-w-full items-center gap-2 rounded-lg border bg-white px-3 text-sm shadow-xs md:flex">
                  <Building2 className="size-4 shrink-0 text-primary" />
                  <span className="truncate font-semibold text-slate-800">{activeMunicipalityTab || userMunicipality}</span>
                  <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-slate-600">
                    {(() => {
                      const currentMunicipality = activeMunicipalityTab || userMunicipality;
                      console.log('🔍 Debug barangay count:', {
                        currentMunicipality,
                        totalBarangays: importedBarangays.length,
                        barangayMunicipalities: importedBarangays.map(b => b.municipality)
                      });

                      const filtered = importedBarangays.filter(b => {
                        if (!currentMunicipality) return true;
                        const normalizedCurrent = currentMunicipality.toLowerCase().replace(/\s+city$/i, '').trim();
                        const normalizedBarangay = b.municipality.toLowerCase().replace(/\s+city$/i, '').trim();
                        console.log('   Comparing:', {
                          currentMunicipality,
                          barangayMunicipality: b.municipality,
                          normalizedCurrent,
                          normalizedBarangay,
                          match: normalizedBarangay === normalizedCurrent
                        });
                        return normalizedBarangay === normalizedCurrent;
                      });

                      console.log('✅ Filtered count:', filtered.length);
                      return filtered.length;
                    })()} brgy • {getConcernTypesForMunicipality(activeMunicipalityTab || userMunicipality).length} types
                  </span>
                </div>
              )}
            </>
          }
        >
          {userAccessLevel !== 'viewing' && (
            <Tabs
              value={activeTab}
              onValueChange={(value) => {
                setActiveTab(value);
                setShowMenuDropdown(false);
              }}
            >
              <TabsList className="h-auto w-full max-w-full justify-start overflow-x-auto sm:w-auto">
                <TabsTrigger value="weekly-report" className="flex-1 gap-2 px-2 py-1.5 max-sm:min-h-9 sm:flex-none sm:px-3 max-sm:[&>svg]:hidden">
                  <FileText />
                  <span className="sm:hidden">Weekly</span>
                  <span className="hidden sm:inline">Weekly Report</span>
                </TabsTrigger>
                {isAdmin && (
                  <TabsTrigger value="barangays" className="flex-1 gap-2 px-2 py-1.5 max-sm:min-h-9 sm:flex-none sm:px-3 max-sm:[&>svg]:hidden">
                    <Building2 />
                    <span className="sm:hidden">Barangays</span>
                    <span className="hidden sm:inline">Barangay Management</span>
                  </TabsTrigger>
                )}
                <TabsTrigger value="concern-types" className="flex-1 gap-2 px-2 py-1.5 max-sm:min-h-9 sm:flex-none sm:px-3 max-sm:[&>svg]:hidden">
                  <AlertTriangle />
                  <span className="sm:hidden">Concerns</span>
                  <span className="hidden sm:inline">Concern Types</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>
          )}
        </PageHeader>

        <PageBody className={cn(isCommandUser ? 'space-y-3 md:space-y-4' : 'space-y-4 md:space-y-6', activeTab === 'weekly-report' && 'max-md:pt-0')}>
          {/* Firestore Quota Warning Banner */}
          {isBlocked && blockedUntil && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 shadow-card">
              <div className="flex items-start gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white text-rose-600 ring-1 ring-inset ring-rose-200">
                  <AlertTriangle className="size-5" />
                </div>
                <div className="flex-1">
                  <h3 className="mb-1 text-base font-semibold text-rose-900">
                    Firestore Quota Exceeded
                  </h3>
                  <p className="mb-3 text-sm text-rose-800">
                    You have reached the daily Firestore write limit. All save operations are temporarily disabled.
                  </p>
                  <div className="space-y-1 rounded-lg border border-rose-100 bg-white/70 p-3">
                    <p className="text-sm text-rose-900">
                      <strong className="font-semibold">Pwede ka ulit mag-save sa:</strong>{" "}
                      <span className="font-mono font-semibold">
                        {blockedUntil.toLocaleString("en-PH", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </span>
                    </p>
                    <p className="flex items-center text-sm text-rose-900">
                      <Clock className="mr-1 inline size-4" />
                      <strong className="font-semibold">Time remaining:</strong>{" "}
                      <span className="ml-1 font-mono font-semibold">{timeLeft}</span>
                    </p>
                  </div>
                  {isAdmin && (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={resetQuotaBlock}
                      className="mt-3"
                    >
                      Reset Quota Block (Admin Only)
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}

          {isCommandUser && (
            <style>{`
            /* Compact table for command-center users */
            .cc-compact table thead th { padding: 0.5rem 0.5rem; }
            .cc-compact table tbody td { padding: 0.375rem 0.5rem; }
            .cc-compact table input,
            .cc-compact table select {
              height: 2rem;
              padding: 0.25rem 0.5rem;
              font-size: 0.875rem;
            }
            .cc-compact .add-entry-row td { padding-top: 0.25rem; padding-bottom: 0.25rem; }
          `}</style>
          )}

          <style>{`
          /* Hover tooltip for table cells */
          .table-cell-hover {
            position: relative;
          }
          
          .command-center-table thead th {
            padding-top: 0.5rem;
            padding-bottom: 0.5rem;
          }

          .command-center-table tbody td {
            padding-top: 0.25rem;
            padding-bottom: 0.25rem;
            vertical-align: middle;
          }

          .command-center-table input,
          .command-center-table select {
            height: 1.9rem;
            padding-top: 0.125rem;
            padding-bottom: 0.125rem;
            line-height: 1.25rem;
          }
          
          .table-cell-hover input,
          .table-cell-hover select {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
          
          .table-cell-hover[data-tooltip]:not([data-tooltip=""]):hover::after {
            content: attr(data-tooltip);
            position: absolute;
            bottom: 100%;
            left: 50%;
            transform: translateX(-50%);
            background-color: rgba(0, 0, 0, 0.95);
            color: white;
            padding: 10px 14px;
            border-radius: 8px;
            font-size: 0.875rem;
            line-height: 1.4;
            white-space: normal;
            word-wrap: break-word;
            max-width: 350px;
            min-width: 150px;
            z-index: 10000;
            pointer-events: none;
            box-shadow: 0 8px 16px rgba(0, 0, 0, 0.3);
            margin-bottom: 8px;
            animation: tooltipFadeIn 0.2s ease-in-out;
          }
          
          .table-cell-hover[data-tooltip]:not([data-tooltip=""]):hover::before {
            content: '';
            position: absolute;
            bottom: 100%;
            left: 50%;
            transform: translateX(-50%);
            border: 7px solid transparent;
            border-top-color: rgba(0, 0, 0, 0.95);
            z-index: 10000;
            pointer-events: none;
            margin-bottom: 1px;
            animation: tooltipFadeIn 0.2s ease-in-out;
          }
          
          @keyframes tooltipFadeIn {
            from {
              opacity: 0;
              transform: translateX(-50%) translateY(5px);
            }
            to {
              opacity: 1;
              transform: translateX(-50%) translateY(0);
            }
          }
        `}</style>
          <Dialog open={showCommandCenterHelp} onOpenChange={(open) => {
            if (!open && dontShowAgain) {
              localStorage.setItem('ccHelpDismissed', '1');
            }
            setShowCommandCenterHelp(open);
          }}>
            <DialogContent className="flex max-h-[92vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
              {/* Header */}
              <DialogHeader className="border-b p-5 pr-14 text-left sm:p-6 max-sm:px-4 max-sm:pb-4 max-sm:pt-7">
                <div className="flex items-center gap-4 max-sm:gap-3">
                  <div className="flex size-12 shrink-0 max-sm:size-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100">
                    <HelpCircle className="size-6" />
                  </div>
                  <div>
                    <DialogTitle className="text-xl">Command Center guide</DialogTitle>
                    <DialogDescription>
                      How to record your barangays' weekly concerns, the action taken and photos.
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="flex-1 space-y-6 overflow-y-auto bg-slate-50/70 p-5 text-sm text-slate-700 sm:p-6 max-sm:space-y-4 max-sm:p-4">
                {/* The 3 things to remember */}
                <section>
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">In short</h3>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {[
                      { icon: NotebookPen, tone: 'bg-blue-50 text-blue-700 ring-blue-100', title: '1. Fill in', body: 'Barangay, concern, counts and the action taken.' },
                      { icon: ImagePlus, tone: 'bg-violet-50 text-violet-700 ring-violet-100', title: '2. Add photos', body: 'Before and after photos of the action (optional).' },
                      { icon: Save, tone: 'bg-emerald-50 text-emerald-700 ring-emerald-100', title: '3. Save data', body: 'Changes save by themselves after a few seconds. Click "Save data" to be sure.' },
                    ].map((item) => (
                      <div key={item.title} className="rounded-xl border bg-white p-4 shadow-sm">
                        <span className={cn('mb-2 flex size-9 items-center justify-center rounded-lg ring-1 ring-inset', item.tone)}>
                          <item.icon className="size-4" />
                        </span>
                        <p className="font-semibold text-slate-900">{item.title}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{item.body}</p>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Step by step */}
                <section className="rounded-xl border bg-white p-4 shadow-sm sm:p-5">
                  <SectionTitle className="mb-4" icon={FileText} tone="blue" title="Step by step" description="Weekly Report tab" />
                  <ol className="relative space-y-4 pl-11 before:absolute before:bottom-3 before:left-[15px] before:top-3 before:w-px before:bg-slate-200">
                    {[
                      { title: 'Pick the month and year', body: <>Use the filters at the top. Your municipality is already selected — you only see your area.</> },
                      { title: 'Click "Add entry" on the date', body: <>Days are grouped by week. Click <b className="text-slate-900">Add entry</b> on the day the concern happened.</> },
                      { title: 'Select the barangay', body: <>Choose the barangay where the concern happened.</> },
                      { title: 'Select the type of concern', body: <>Pick the concern from the list (for example Road Obstructions).</> },
                      { title: 'Enter the number of cases', body: <>Type it in the highlighted <b className="text-slate-900">Week</b> box — only the week of that date can be filled in.</> },
                      { title: 'Write the remarks', body: <>What the barangay did — e.g. "Cleared road obstruction", "Issued verbal warning", "Coordinated with PNP".</> },
                      { title: 'Add another entry if needed', body: <>Click <b className="text-slate-900">Add entry</b> under the date for another barangay or concern on the same day. The ✕ at the end of a row removes it.</> },
                      { title: 'Upload before & after photos', body: <>Click <b className="text-slate-900">Upload</b> on the entry. See "Photos" below.</>, tone: 'blue' },
                      { title: 'Click "Save data"', body: <>Changes are saved automatically a few seconds after you stop typing. Click <b className="text-slate-900">Save data</b> (top of the report, or the floating button on phones) to save right away — <b className="text-rose-700">always do this before closing the page or switching municipality.</b></>, tone: 'emerald' },
                    ].map((step, index) => (
                      <li key={step.title} className="relative">
                        <span
                          className={cn(
                            'absolute -left-11 top-0 flex size-8 items-center justify-center rounded-full text-xs font-bold ring-4 ring-white',
                            step.tone === 'emerald' ? 'bg-emerald-600 text-white' : step.tone === 'blue' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
                          )}
                        >
                          {index + 1}
                        </span>
                        <p className="pt-1 font-semibold text-slate-900">{step.title}</p>
                        <p className="mt-0.5 leading-relaxed text-muted-foreground">{step.body}</p>
                      </li>
                    ))}
                  </ol>
                </section>

                {/* Photos */}
                <section className="rounded-xl border bg-white p-4 shadow-sm sm:p-5">
                  <SectionTitle className="mb-4" icon={Image} tone="violet" title="Before & after photos" description="Proof of the action taken" />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-3">
                      <p className="flex items-center gap-2 font-semibold text-blue-800">
                        <span className="flex size-5 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white">B</span>
                        Before
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">The condition before the action. Add these first.</p>
                    </div>
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
                      <p className="flex items-center gap-2 font-semibold text-emerald-800">
                        <span className="flex size-5 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white">A</span>
                        After
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">The result after the action. Opens once there are before photos.</p>
                    </div>
                  </div>
                  <ul className="mt-4 space-y-2">
                    {[
                      <>Click the box or <b className="text-slate-900">drag images onto it</b>. You can pick several photos at once.</>,
                      <>Need photos of another spot? Click <b className="text-slate-900">Add another photo set</b>.</>,
                      <>Photos are made smaller automatically before uploading.</>,
                      <>Once there are after photos, fill in <b className="text-slate-900">Action taken</b>, then click <b className="text-slate-900">Upload photos</b>.</>,
                      <>To look at photos, open the entry's photos and click a photo to see it full screen (use ← → to move).</>,
                    ].map((text, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                        <span className="leading-relaxed">{text}</span>
                      </li>
                    ))}
                  </ul>
                </section>

                {/* More features */}
                <section className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-xl border bg-white p-4 shadow-sm sm:p-5">
                    <SectionTitle className="mb-3" icon={AlertTriangle} tone="amber" title="Concern Types tab" />
                    <ul className="space-y-2">
                      <li className="flex items-start gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-emerald-600" /><span>See the list of concerns you can choose in the report.</span></li>
                      <li className="flex items-start gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-emerald-600" /><span>Type new ones in <b className="text-slate-900">Add concern types</b> (one per line) and click the button. Use the search box to find one quickly.</span></li>
                    </ul>
                  </div>
                  <div className="rounded-xl border bg-white p-4 shadow-sm sm:p-5">
                    <SectionTitle className="mb-3" icon={Trophy} tone="blue" title="Top Performers rank" />
                    <ul className="space-y-2">
                      <li className="flex items-start gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-emerald-600" /><span>Each municipality shows its rank (#1–#12) for the selected month.</span></li>
                      <li className="flex items-start gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-emerald-600" /><span>The rank updates after you save the weekly report.</span></li>
                    </ul>
                  </div>
                  {isAdmin && (
                    <div className="rounded-xl border bg-white p-4 shadow-sm sm:p-5 md:col-span-2">
                      <SectionTitle
                        className="mb-3"
                        icon={Wrench}
                        tone="slate"
                        title="Tools menu"
                        action={<Badge variant="outline" className="border-slate-200 bg-slate-50 text-slate-600">Administrators</Badge>}
                      />
                      <ul className="grid gap-2 sm:grid-cols-2">
                        <li className="flex items-start gap-2.5"><Upload className="mt-0.5 size-4 shrink-0 text-slate-500" /><span><b className="text-slate-900">Import Excel</b> — one month, or tick "Import all months at once".</span></li>
                        <li className="flex items-start gap-2.5"><Save className="mt-0.5 size-4 shrink-0 text-slate-500" /><span><b className="text-slate-900">Save all imported months</b> after an import.</span></li>
                        <li className="flex items-start gap-2.5"><Copy className="mt-0.5 size-4 shrink-0 text-slate-500" /><span><b className="text-slate-900">Duplicate month</b> to copy monthly data.</span></li>
                        <li className="flex items-start gap-2.5"><X className="mt-0.5 size-4 shrink-0 text-rose-500" /><span><b className="text-slate-900">Clear data</b> deletes data — use with care.</span></li>
                      </ul>
                    </div>
                  )}
                </section>

                {/* Tips */}
                <section className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 sm:p-5">
                  <SectionTitle className="mb-3" icon={Lightbulb} tone="amber" title="Good to know" />
                  <ul className="space-y-2">
                    <li className="flex items-start gap-2.5"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-rose-600" /><span className="font-semibold text-rose-700">Click "Save data" before you close the page. Changes also save automatically a few seconds after you stop typing.</span></li>
                    <li className="flex items-start gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-amber-600" /><span>To see changes made on another device, refresh the page (F5).</span></li>
                    <li className="flex items-start gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-amber-600" /><span>See what changed in Command Center under <b className="text-slate-900">What's new</b> in the sidebar.</span></li>
                    <li className="flex items-start gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-amber-600" /><span>Open this guide anytime with <b className="text-slate-900">Help &amp; Guide</b> in the sidebar.</span></li>
                  </ul>
                </section>
              </div>

              {/* Footer */}
              <DialogFooter className="flex-row items-center gap-3 border-t bg-white p-4 sm:justify-between max-sm:flex-col max-sm:items-stretch max-sm:[&>button]:h-11">
                <Label htmlFor="dont-show-again" className="mr-auto cursor-pointer text-xs font-normal text-muted-foreground">
                  <input
                    id="dont-show-again"
                    name="dont-show-again"
                    type="checkbox"
                    checked={dontShowAgain}
                    onChange={(e) => setDontShowAgain(e.target.checked)}
                    className={CHECKBOX}
                  />
                  Don't show this when I log in
                </Label>
                <Button
                  onClick={() => {
                    if (dontShowAgain) localStorage.setItem('ccHelpDismissed', '1');
                    setShowCommandCenterHelp(false);
                  }}
                >
                  <Check />
                  Got it
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Main Dashboard */}
          <div className="space-y-1 sm:space-y-2">



            {/* Weekly Report Section */}
            {activeTab === "weekly-report" && (
              <div className="flex h-full flex-col max-md:gap-3">
                {/* Sticky Filter Section (phones: the card box goes away and the filters stick to the top) */}
                <Card className="gap-0 py-0 max-md:contents">
                  <CardContent className="p-4 max-md:contents md:space-y-4">
                    {/* Weekly Report Header */}
                    <div className="flex flex-col items-start justify-between gap-4 lg:flex-row">
                      <SectionTitle
                        icon={FileText}
                        tone="blue"
                        className="w-full lg:w-auto max-md:hidden"
                        title={<span className="text-base sm:text-lg">Weekly Report - {selectedMonth} {selectedYear}</span>}
                        description={activeMunicipalityTab ? (
                          <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                              <Building2 className="size-3.5 text-slate-400" />
                              {activeMunicipalityTab}
                            </span>
                            {(() => {
                              const rankInfo = getMunicipalityRank(municipalityRanks, activeMunicipalityTab);
                              if (!rankInfo) return null;
                              return (
                                <ToneBadge
                                  tone={rankInfo.rank <= 3 ? "amber" : "blue"}
                                  icon={Trophy}
                                  className="tabular-nums"
                                >
                                  <span title={`Top Performers rank (I-Patroller) for ${selectedMonth} ${selectedYear}`}>
                                    Rank #{rankInfo.rank} of {rankInfo.total}
                                  </span>
                                </ToneBadge>
                              );
                            })()}
                            <span>
                              {getConcernTypesForMunicipality(activeMunicipalityTab).length} concern types •{' '}
                              {importedBarangays.filter(b => {
                                if (!activeMunicipalityTab) return false;
                                const normalizedTab = activeMunicipalityTab.toLowerCase().replace(/\s+city$/i, '').trim();
                                const normalizedBarangay = b.municipality.toLowerCase().replace(/\s+city$/i, '').trim();
                                return normalizedBarangay === normalizedTab;
                              }).length} barangays
                            </span>
                          </span>
                        ) : undefined}
                      />

                      {(isAdmin || isReadOnly || isCommandUser) && (
                        <div className="flex w-full flex-col gap-3 lg:ml-auto lg:w-auto lg:flex-row lg:items-start">
                          {/* Action Taken Count Card */}
                          <button
                            type="button"
                            onClick={() => setShowActionTakenModal(true)}
                            title={activeMunicipalityTab ? `Action taken with after photos — overall average for ${activeMunicipalityTab}` : "Action taken with after photos"}
                            className="group flex shrink-0 items-center gap-3 rounded-xl border bg-white px-3 py-2 text-left shadow-xs transition-colors hover:border-emerald-300 hover:bg-emerald-50/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-500/15 lg:w-56"
                          >
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-100">
                              <CheckCircle className="size-4" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-[11px] font-medium leading-tight text-muted-foreground">Action taken</span>
                              <span className="flex items-baseline gap-1.5">
                                <span className="text-base font-bold tabular-nums text-slate-900">{getActionTakenCount().count}</span>
                                {activeMunicipalityTab && (
                                  <span className="text-xs font-semibold tabular-nums text-emerald-600">{getCriteriaOverallPercentage()}% avg</span>
                                )}
                              </span>
                            </span>
                            <ChevronRight className="size-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-600" />
                          </button>

                          {/* Municipality Tabs */}
                          {(isAdmin || isReadOnly) && (
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <div className="text-xs font-medium text-muted-foreground">Municipality</div>
                                <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground" title="Rank from I-Patroller > Top performers for the selected month">
                                  {ranksLoading ? <Loader2 className="size-3 animate-spin" /> : <Trophy className="size-3 text-amber-500" />}
                                  #rank = Top performers
                                </span>
                                {!Object.values(municipalitiesByDistrict).flat().length && (
                                  <div className="ml-auto text-xs text-rose-600">No municipalities configured</div>
                                )}
                              </div>

                              <div className="mt-1.5 grid grid-cols-3 justify-items-stretch gap-1.5 sm:grid-cols-4 lg:grid-cols-6">
                                {Object.values(municipalitiesByDistrict).flat().map((municipality) => {
                                  const isActive = activeMunicipalityTab === municipality;
                                  const rankInfo = getMunicipalityRank(municipalityRanks, municipality);
                                  return (
                                    <Button
                                      key={municipality}
                                      type="button"
                                      size="sm"
                                      variant={isActive ? 'default' : 'outline'}
                                      onClick={() => handleMunicipalityTabChange(municipality)}
                                      className="w-full min-w-0 gap-1.5 px-2 max-md:h-9"
                                      title={rankInfo ? `${municipality} — Top performers rank #${rankInfo.rank}` : municipality}
                                    >
                                      {rankInfo && (
                                        <span
                                          className={cn(
                                            "shrink-0 rounded px-1 text-[10px] font-bold leading-4 tabular-nums",
                                            isActive
                                              ? "bg-white/20 text-white"
                                              : rankInfo.rank === 1
                                                ? "bg-amber-100 text-amber-800"
                                                : rankInfo.rank === 2
                                                  ? "bg-slate-200 text-slate-700"
                                                  : rankInfo.rank === 3
                                                    ? "bg-orange-100 text-orange-800"
                                                    : "bg-slate-100 text-slate-500"
                                          )}
                                        >
                                          #{rankInfo.rank}
                                        </span>
                                      )}
                                      <span className="block truncate">{municipality}</span>
                                    </Button>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <Separator className="max-md:hidden" />

                    {/* Filters & actions */}
                    <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between max-md:sticky max-md:top-0 max-md:z-20 max-md:order-first max-md:-mx-4 max-md:gap-2 max-md:border-b max-md:bg-white/95 max-md:px-4 max-md:py-2 max-md:shadow-xs max-md:backdrop-blur-md sm:max-md:-mx-6 sm:max-md:px-6">
                      <div className="flex w-full flex-wrap items-center gap-2 xl:w-auto xl:flex-1">
                        <div className="relative w-[calc(50%-0.25rem)] sm:w-40">
                          <Label htmlFor="month-select" className="sr-only">Month</Label>
                          <CalendarDays className="pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-slate-400" />
                          <select
                            id="month-select"
                            name="month-select"
                            value={selectedMonth}
                            onChange={async (e) => {
                              const newMonth = e.target.value;
                              if (newMonth === selectedMonth) return;
                              if (hasUnsavedChanges && activeMunicipalityTab) {
                                console.log(`💾 Auto-saving changes for ${activeMunicipalityTab} before month switch...`);
                                await handleSaveWeeklyReport(true, true);
                              }
                              const dates = generateDates(newMonth, selectedYear);
                              const initialData = {};
                              dates.forEach(date => {
                                initialData[date] = [];
                              });
                              setWeeklyReportData(initialData);
                              weeklyReportDataRef.current = initialData;
                              firestoreBaselineRef.current = {};
                              setHasUnsavedChanges(false);
                              console.log('📅 Month dropdown changed from:', selectedMonth, 'to:', newMonth);
                              setSelectedMonth(newMonth);
                            }}
                            disabled={isFilterReadOnly}
                            className={cn(NATIVE_SELECT, "pl-9")}
                          >
                            {months.map((month) => (
                              <option key={month} value={month}>{month}</option>
                            ))}
                          </select>
                        </div>
                        <div className="relative w-[calc(50%-0.25rem)] sm:w-28">
                          <Label htmlFor="year-select" className="sr-only">Year</Label>
                          <CalendarDays className="pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-slate-400" />
                          <select
                            id="year-select"
                            name="year-select"
                            value={selectedYear}
                            onChange={async (e) => {
                              const newYear = e.target.value;
                              if (newYear === selectedYear) return;
                              if (hasUnsavedChanges && activeMunicipalityTab) {
                                console.log(`💾 Auto-saving changes for ${activeMunicipalityTab} before year switch...`);
                                await handleSaveWeeklyReport(true, true);
                              }
                              const dates = generateDates(selectedMonth, newYear);
                              const initialData = {};
                              dates.forEach(date => {
                                initialData[date] = [];
                              });
                              setWeeklyReportData(initialData);
                              weeklyReportDataRef.current = initialData;
                              firestoreBaselineRef.current = {};
                              setHasUnsavedChanges(false);
                              setSelectedYear(newYear);
                            }}
                            disabled={isFilterReadOnly}
                            className={cn(NATIVE_SELECT, "pl-9")}
                          >
                            {years.map((year) => (
                              <option key={year} value={year}>{year}</option>
                            ))}
                          </select>
                        </div>
                        <div className="relative w-[calc(50%-0.25rem)] sm:w-56">
                          <Label htmlFor="barangay-filter" className="sr-only">Barangay</Label>
                          <MapPin className="pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-slate-400 max-md:hidden" />
                          <select
                            id="barangay-filter"
                            name="barangay-filter"
                            value={selectedBarangayFilter}
                            onChange={(e) => setSelectedBarangayFilter(e.target.value)}
                            disabled={isFilterReadOnly}
                            className={cn(NATIVE_SELECT, "pl-9 max-md:pl-3")}
                          >
                            <option value="">All Barangays</option>
                            {importedBarangays
                              .filter(barangay => {
                                if (!activeMunicipalityTab) return true;
                                const normalizedTab = activeMunicipalityTab.toLowerCase().replace(/\s+city$/i, '').trim();
                                const normalizedBarangay = barangay.municipality.toLowerCase().replace(/\s+city$/i, '').trim();
                                return normalizedBarangay === normalizedTab;
                              })
                              .map((barangay) => (
                                <option key={barangay.id} value={`${barangay.name}, ${barangay.municipality}`}>
                                  {barangay.name} ({barangay.municipality})
                                </option>
                              ))}
                          </select>
                        </div>
                        <div className="w-[calc(50%-0.25rem)] sm:w-full sm:min-w-[200px] sm:flex-1 xl:max-w-xs">
                          <Label className="sr-only">Search</Label>
                          <SearchInput
                            value={searchTerm}
                            onChange={(value) => setSearchTerm(value)}
                            placeholder="Search entries..."
                            className="[&_input]:h-9"
                          />
                        </div>
                      </div>

                      <div className="hidden w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto md:flex">
                        {isAdmin && Object.keys(allMonthsData || {}).length > 0 && (
                          <Button
                            variant="outline"
                            onClick={handleSaveAllMonths}
                            disabled={isSavingAllMonths}
                            title="Save All Imported Months"
                            className="border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 hover:text-amber-900"
                          >
                            {isSavingAllMonths ? <Loader2 className="animate-spin" /> : <Save />}
                            {isSavingAllMonths
                              ? `Saving ${saveAllProgress.current}/${saveAllProgress.total}`
                              : `Save all months (${Object.keys(allMonthsData || {}).length})`}
                          </Button>
                        )}

                        {isAdmin && (
                          <DropdownMenu modal={false}>
                            <DropdownMenuTrigger asChild>
                              <Button variant="outline" title="Import, duplicate and clear data">
                                {(isImportingExcel || isImportingAllMonths || isDuplicatingJan) ? <Loader2 className="animate-spin" /> : <Wrench />}
                                {isImportingExcel ? 'Importing…' : isImportingAllMonths ? 'Importing all…' : isDuplicatingJan ? 'Duplicating…' : 'Tools'}
                                <ChevronDown className="opacity-60" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-64">
                              <DropdownMenuLabel className="text-xs text-muted-foreground">Data tools</DropdownMenuLabel>
                              <DropdownMenuItem
                                disabled={isImportingExcel || isImportingAllMonths}
                                onSelect={() => document.getElementById('excel-file-input').click()}
                              >
                                <FileSpreadsheet className="text-emerald-600" />
                                {importAllMonths ? 'Import all months (Excel)' : 'Import Excel'}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                role="menuitemcheckbox"
                                aria-checked={importAllMonths}
                                onSelect={(e) => { e.preventDefault(); setImportAllMonths(!importAllMonths); }}
                              >
                                <span className={cn("flex size-4 shrink-0 items-center justify-center rounded border", importAllMonths ? "border-primary bg-primary" : "border-slate-300 bg-white")}>
                                  {importAllMonths && <Check className="size-3 text-white" strokeWidth={3} />}
                                </span>
                                Import all months at once
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                disabled={isDuplicatingJan}
                                onSelect={() => setShowDuplicateJanModal(true)}
                              >
                                <Copy />
                                Duplicate month…
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                disabled={isSavingAllMonths || !Object.keys(allMonthsData || {}).length}
                                onSelect={handleSaveAllMonths}
                              >
                                <Save />
                                Save all imported months
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem variant="destructive" onSelect={() => setShowClearModal(true)}>
                                <AlertTriangle />
                                Clear data…
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}

                        {/* MANUAL SAVE DATA BUTTON - Added back for cross-device sync */}
                        <Button
                          onClick={() => handleSaveWeeklyReport(false)}
                          disabled={isLoadingWeeklyReports || !selectedMonth || !selectedYear || !activeMunicipalityTab}
                          title="Save current data to Firestore for cross-device sync"
                          className="flex-1 sm:flex-none"
                        >
                          {isLoadingWeeklyReports ? <Loader2 className="animate-spin" /> : <Save />}
                          Save data
                        </Button>

                        {/* Dialogs opened from the Tools menu */}
                        <div className="contents">
                          {isAdmin && (
                            <Dialog open={showDuplicateJanModal} onOpenChange={setShowDuplicateJanModal}>
                              <DialogContent className="max-w-md max-sm:overflow-y-auto">
                                <DialogHeader>
                                  <DialogTitle>Duplicate Monthly Data</DialogTitle>
                                  <DialogDescription>
                                    Select the year range to duplicate. This will copy all municipalities' January data.
                                  </DialogDescription>
                                </DialogHeader>
                                <div className="space-y-4">
                                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div className="space-y-1.5">
                                      <Label htmlFor="duplicate-from-month">From month</Label>
                                      <select
                                        id="duplicate-from-month"
                                        className={NATIVE_SELECT}
                                        value={duplicateFromMonth}
                                        onChange={(e) => setDuplicateFromMonth(e.target.value)}
                                      >
                                        {months.map(m => (
                                          <option key={`from-m-${m}`} value={m}>{m}</option>
                                        ))}
                                      </select>
                                    </div>
                                    <div className="space-y-1.5">
                                      <Label htmlFor="duplicate-from-year">From year</Label>
                                      <select
                                        id="duplicate-from-year"
                                        className={NATIVE_SELECT}
                                        value={duplicateFromYear}
                                        onChange={(e) => setDuplicateFromYear(e.target.value)}
                                      >
                                        {years.map(y => (
                                          <option key={`from-${y}`} value={y}>{y}</option>
                                        ))}
                                      </select>
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div className="space-y-1.5">
                                      <Label htmlFor="duplicate-to-month">To month</Label>
                                      <select
                                        id="duplicate-to-month"
                                        className={NATIVE_SELECT}
                                        value={duplicateToMonth}
                                        onChange={(e) => setDuplicateToMonth(e.target.value)}
                                      >
                                        {months.map(m => (
                                          <option key={`to-m-${m}`} value={m}>{m}</option>
                                        ))}
                                      </select>
                                    </div>
                                    <div className="space-y-1.5">
                                      <Label htmlFor="duplicate-to-year">To year</Label>
                                      <select
                                        id="duplicate-to-year"
                                        className={NATIVE_SELECT}
                                        value={duplicateToYear}
                                        onChange={(e) => setDuplicateToYear(e.target.value)}
                                      >
                                        {years.map(y => (
                                          <option key={`to-${y}`} value={y}>{y}</option>
                                        ))}
                                      </select>
                                    </div>
                                  </div>
                                  {(duplicateFromMonth === duplicateToMonth && duplicateFromYear === duplicateToYear) && (
                                    <p className="text-sm text-rose-600">From and To must not be the same month and year.</p>
                                  )}
                                </div>
                                <DialogFooter className="max-sm:[&>button]:h-11">
                                  <Button
                                    variant="outline"
                                    onClick={() => setShowDuplicateJanModal(false)}
                                  >
                                    Cancel
                                  </Button>
                                  <Button
                                    disabled={isDuplicatingJan || (duplicateFromMonth === duplicateToMonth && duplicateFromYear === duplicateToYear)}
                                    onClick={async () => {
                                      await duplicateMonthFromTo(duplicateFromMonth, duplicateFromYear, duplicateToMonth, duplicateToYear);
                                      setShowDuplicateJanModal(false);
                                    }}
                                    title={`Duplicate ${duplicateFromMonth} ${duplicateFromYear} → ${duplicateToMonth} ${duplicateToYear}`}
                                  >
                                    {isDuplicatingJan ? 'Duplicating…' : 'Duplicate'}
                                  </Button>
                                </DialogFooter>
                              </DialogContent>
                            </Dialog>
                          )}

                          {isAdmin && (
                            <Dialog open={showClearModal} onOpenChange={setShowClearModal}>

                              <DialogContent className="max-sm:overflow-y-auto sm:max-w-md">
                                <DialogHeader>
                                  <DialogTitle className="flex items-center gap-2">
                                    <AlertTriangle className="size-5 text-rose-600" />
                                    Clear Data Options
                                  </DialogTitle>
                                  <DialogDescription>
                                    Choose which data you want to clear. This action cannot be undone.
                                  </DialogDescription>
                                </DialogHeader>

                                <div className="space-y-3">
                                  {/* Clear Active Municipality */}
                                  <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-4">
                                    <div className="flex items-center gap-3">
                                      <div className="min-w-0 flex-1">
                                        <h4 className="text-sm font-semibold text-rose-900">Clear Active Municipality</h4>
                                        <p className="mt-0.5 text-xs text-rose-700">Clear data for {activeMunicipalityTab}</p>
                                      </div>
                                      <Button
                                        variant="destructive"
                                        size="sm"
                                        onClick={() => {
                                          handleClearActiveMunicipalityData();
                                          setShowClearModal(false);
                                        }}
                                      >
                                        Clear
                                      </Button>
                                    </div>
                                  </div>

                                  {/* Clear Selected Municipality */}
                                  <div className="rounded-xl border bg-slate-50/60 p-4">
                                    <h4 className="mb-3 text-sm font-semibold text-slate-900">Clear Selected Municipality</h4>
                                    <div className="space-y-2">
                                      <select
                                        id="clear-municipality-select"
                                        name="clear-municipality-select"
                                        value={selectedClearMunicipality}
                                        onChange={(e) => setSelectedClearMunicipality(e.target.value)}
                                        className={NATIVE_SELECT}
                                      >
                                        <option value="">Choose municipality...</option>
                                        {Object.values(municipalitiesByDistrict).flat().map((municipality) => (
                                          <option key={municipality} value={municipality}>{municipality}</option>
                                        ))}
                                      </select>
                                      <Button
                                        variant="destructive"
                                        size="sm"
                                        onClick={() => {
                                          handleClearSelectedMunicipalityData();
                                          setShowClearModal(false);
                                        }}
                                        disabled={!selectedClearMunicipality}
                                        className="w-full"
                                      >
                                        <AlertTriangle />
                                        Clear Selected
                                      </Button>
                                    </div>
                                  </div>

                                  {/* Clear All Entries */}
                                  <div className="rounded-xl border border-rose-300 bg-rose-50 p-4">
                                    <div className="flex items-center gap-3">
                                      <AlertTriangle className="size-5 shrink-0 text-rose-700" />
                                      <div className="min-w-0 flex-1">
                                        <h4 className="text-sm font-semibold text-rose-900">Clear All Entries</h4>
                                        <p className="mt-0.5 text-xs text-rose-700">Reset ALL data for ALL municipalities across ALL months and years but keep dropdown options</p>
                                      </div>
                                      <Button
                                        variant="destructive"
                                        size="sm"
                                        onClick={() => {
                                          handleClearAllData();
                                          setShowClearModal(false);
                                        }}
                                      >
                                        Clear All
                                      </Button>
                                    </div>
                                  </div>
                                </div>

                                <DialogFooter className="max-sm:[&>button]:h-11">
                                  <Button variant="outline" onClick={() => setShowClearModal(false)}>
                                    Cancel
                                  </Button>
                                </DialogFooter>
                              </DialogContent>
                            </Dialog>
                          )}
                        </div>

                        <input
                          id="excel-file-input"
                          name="excel-file-input"
                          type="file"
                          accept=".xlsx,.xls,.csv"
                          onChange={handleExcelFileSelect}
                          className="hidden"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                  {/* Scrollable Table Section */}
                  <div className="flex-1 overflow-auto max-md:overflow-visible">
                    <div className="md:pt-4">
                      <Card className={`relative gap-0 overflow-hidden py-0 max-md:overflow-visible max-md:rounded-none max-md:border-0 max-md:bg-transparent max-md:shadow-none ${isCommandUser ? 'cc-compact' : ''}`}>
                        {(() => {
                          // ── Helpers for the redesigned weekly table ──
                          const monthIndex = months.indexOf(selectedMonth);
                          const lastDay = new Date(selectedYear, monthIndex + 1, 0).getDate();
                          const WEEK_RANGES = { 1: [1, 7], 2: [8, 14], 3: [15, 21], 4: [22, lastDay] };
                          const shortMonth = String(selectedMonth).slice(0, 3);
                          const toNum = (v) => { const n = parseInt(v, 10); return isNaN(n) ? 0 : n; };
                          const entryTotal = (e) => toNum(e.week1) + toNum(e.week2) + toNum(e.week3) + toNum(e.week4);
                          const todayLabel = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
                          const COLS = 10;
                          const hasPhotos = (entry) => !!entry.photos && (
                            !!(entry.photos.before || entry.photos.after) ||
                            (Array.isArray(entry.photos.rows) && entry.photos.rows.length > 0)
                          );
                          const photoCount = (entry) => {
                            const list = (v) => (Array.isArray(v) ? v.length : v ? 1 : 0);
                            const p = entry.photos || {};
                            if (Array.isArray(p.rows) && p.rows.length) {
                              return p.rows.reduce((n, r) => n + list(r.before) + list(r.after), 0);
                            }
                            return list(p.before) + list(p.after);
                          };
                          const hasAfterWithRemarks = (entry) => entry.remarks && (
                            (Array.isArray(entry.photos?.after) && entry.photos.after.length > 0) ||
                            (Array.isArray(entry.photos?.rows) && entry.photos.rows.some((row) => Array.isArray(row.after) && row.after.length > 0))
                          );
                          // Week totals (of what is shown) for the week header rows
                          const weekTotals = { 1: { entries: 0, total: 0 }, 2: { entries: 0, total: 0 }, 3: { entries: 0, total: 0 }, 4: { entries: 0, total: 0 } };
                          currentDates.forEach((d) => {
                            const w = getWeekNumber(d);
                            getSearchFilteredEntries(d).forEach(({ entry }) => {
                              weekTotals[w].entries += 1;
                              weekTotals[w].total += entryTotal(entry);
                            });
                          });

                          const barangayOptions = availableBarangays.map((barangay) => (
                            <option key={barangay.id} value={`${barangay.name}, ${barangay.municipality}`}>
                              {isCommandUser ? barangay.name : `${barangay.name} (${barangay.municipality})`}
                            </option>
                          ));
                          const concernOptions = availableConcernTypes.map((type) => (
                            <option key={type.id || type} value={type.name || type}>
                              {type.name || type}
                            </option>
                          ));

                          const renderDateCell = (date, weekNumber, rowSpan, hasEntries) => {
                            const d = new Date(date);
                            const valid = !isNaN(d.getTime());
                            const isToday = date === todayLabel;
                            return (
                              <TableCell rowSpan={rowSpan} className={cn('border-r px-3 py-1.5 align-top', isToday && 'bg-blue-50/60')}>
                                <div className="flex items-baseline gap-1.5">
                                  <span className="text-sm font-semibold tabular-nums text-slate-900">
                                    {valid ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : date}
                                  </span>
                                  {valid && <span className="text-xs text-muted-foreground">{d.toLocaleDateString('en-US', { weekday: 'short' })}</span>}
                                </div>
                                {isToday && <span className="mt-0.5 inline-block rounded bg-blue-600 px-1.5 py-px text-[10px] font-semibold text-white">Today</span>}
                                {hasEntries && !isReadOnly && (
                                  <button
                                    type="button"
                                    onClick={() => addDateEntry(date)}
                                    className="mt-1 flex items-center gap-1 rounded px-1 py-0.5 text-[11px] font-medium text-primary hover:bg-blue-50"
                                    title={`Add another entry for ${date}`}
                                  >
                                    <Plus className="size-3" />
                                    Add entry
                                  </button>
                                )}
                              </TableCell>
                            );
                          };

                          const renderWeekCell = (date, entryIndex, entry, w, weekNumber) => {
                            const field = `week${w}`;
                            const isOwnWeek = w === weekNumber;
                            const hasValue = toNum(entry[field]) > 0;
                            if (!isOwnWeek && !hasValue) {
                              return (
                                <TableCell key={w} className="px-1.5 py-1 text-center text-slate-300" title={`${date} is in Week ${weekNumber}`}>
                                  –
                                </TableCell>
                              );
                            }
                            return (
                              <TableCell key={w} className={cn('px-1.5 py-1', isOwnWeek && 'bg-blue-50/40')}>
                                <input
                                  id={`existing-week${w}-${date}-${entryIndex}`}
                                  name={`existing-week${w}-${date}-${entryIndex}`}
                                  type="number"
                                  min="0"
                                  step="1"
                                  disabled={isReadOnly}
                                  className={cn(CELL_NUMBER, !isOwnWeek && 'border-amber-300 bg-amber-50/60')}
                                  placeholder="0"
                                  value={entry[field]}
                                  onChange={(e) => updateDateData(date, entryIndex, field, e.target.value)}
                                  title={isOwnWeek ? `Number of cases — Week ${w}` : `Saved under Week ${w} (this date is in Week ${weekNumber})`}
                                  aria-label={`Week ${w} count for ${date}`}
                                />
                              </TableCell>
                            );
                          };

                          const renderPhotosCell = (date, entryIndex, entry, mobile = false) => (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {hasPhotos(entry) ? (
                                <>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleViewPhotos(date, entryIndex)}
                                    className={cn(mobile ? 'h-10 bg-white' : 'h-7', 'border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800')}
                                    title="View photos"
                                  >
                                    <Eye />
                                    View
                                    <span className="rounded bg-emerald-100 px-1 text-[10px] font-semibold tabular-nums text-emerald-800">{photoCount(entry)}</span>
                                  </Button>
                                  {!isReadOnly && canUserEditPhotos(entry) && (
                                    <Button
                                      variant="outline"
                                      size="icon-sm"
                                      onClick={() => handleOpenPhotoUpload(date, entryIndex)}
                                      className={mobile ? 'size-10 bg-white' : 'size-7'}
                                      title={isAdmin ? 'Edit photos (admin)' : 'Edit / add photos'}
                                      aria-label="Edit photos"
                                    >
                                      <Edit />
                                    </Button>
                                  )}
                                  {isAdmin && (
                                    <Button
                                      variant="outline"
                                      size="icon-sm"
                                      onClick={() => handleResetPhotos(date, entryIndex)}
                                      className={cn(mobile ? 'size-10 bg-white' : 'size-7', 'border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700')}
                                      title="Reset photos (admin only)"
                                      aria-label="Reset photos"
                                    >
                                      <X />
                                    </Button>
                                  )}
                                </>
                              ) : (
                                !isReadOnly && (
                                  <span
                                    className="inline-flex"
                                    title={
                                      isEntryIncomplete(entry)
                                        ? 'Fill in Barangay, Concern type, the number of cases and Remarks first'
                                        : 'Upload before & after photos'
                                    }
                                  >
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleOpenPhotoUpload(date, entryIndex)}
                                      disabled={isEntryIncomplete(entry)}
                                      className={cn(mobile ? 'h-10 bg-white px-4' : 'h-7', 'text-primary hover:bg-blue-50 hover:text-blue-700')}
                                    >
                                      <Upload />
                                      Upload
                                    </Button>
                                  </span>
                                )
                              )}
                              {hasAfterWithRemarks(entry) && (
                                <div className="group relative">
                                  <div className="flex cursor-default items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-1.5 py-1 text-amber-800">
                                    <NotebookPen className="size-3.5 text-amber-600" />
                                    <span className="text-[11px] font-medium">Action taken</span>
                                  </div>
                                  <div className="pointer-events-none invisible absolute bottom-full right-0 z-[9999] mb-2 min-w-[200px] max-w-[280px] rounded-lg border bg-white p-3 opacity-0 shadow-elevated transition-all duration-200 group-hover:visible group-hover:opacity-100">
                                    <div className="mb-2 flex items-center gap-2 border-b pb-2">
                                      <NotebookPen className="size-3.5 text-amber-600" />
                                      <span className="text-xs font-semibold text-slate-900">Action taken</span>
                                    </div>
                                    <p className="max-h-32 overflow-y-auto whitespace-pre-wrap break-words pr-1 text-xs leading-relaxed text-slate-700">{entry.remarks}</p>
                                    <div className="absolute -bottom-1.5 right-6 size-3 rotate-45 border-b border-r bg-white"></div>
                                  </div>
                                </div>
                              )}
                            </div>
                          );

                          return (
                            <>
                            <div className="hidden max-h-[calc(100vh-400px)] overflow-x-auto overflow-y-auto md:block" style={{ paddingBottom: '72px' }}>
                              <table className="command-center-table w-full min-w-[1180px] table-fixed caption-bottom text-sm">
                                <colgroup>
                                  <col className="w-[104px]" />
                                  <col className="w-[190px]" />
                                  <col className="w-[210px]" />
                                  <col className="w-[72px]" />
                                  <col className="w-[72px]" />
                                  <col className="w-[72px]" />
                                  <col className="w-[72px]" />
                                  <col />
                                  <col className="w-[210px]" />
                                  <col className="w-[44px]" />
                                </colgroup>
                                <TableHeader className="sticky top-0 z-40 bg-slate-50">
                                  <TableRow className="border-b bg-slate-50 hover:bg-slate-50">
                                    <TableHead className="border-r bg-slate-50 text-slate-700">Date</TableHead>
                                    <TableHead className="bg-slate-50 text-slate-700">
                                      <span className="flex items-center gap-1.5"><MapPinIcon className="size-3.5 text-slate-400" />Barangay</span>
                                    </TableHead>
                                    <TableHead className="border-r bg-slate-50 text-slate-700">
                                      <span className="flex items-center gap-1.5"><AlertTriangle className="size-3.5 text-slate-400" />Concern type</span>
                                    </TableHead>
                                    {[1, 2, 3, 4].map((w) => (
                                      <TableHead key={w} className={cn('bg-slate-50 px-1 text-center normal-case tracking-normal', w === 4 && 'border-r')}>
                                        <div className="text-xs font-semibold text-slate-800">Week {w}</div>
                                        <div className="text-[10px] font-normal text-muted-foreground">{shortMonth} {WEEK_RANGES[w][0]}–{WEEK_RANGES[w][1]}</div>
                                      </TableHead>
                                    ))}
                                    <TableHead className="border-r bg-slate-50 text-slate-700">
                                      <span className="flex items-center gap-1.5"><MessageSquare className="size-3.5 text-slate-400" />Remarks</span>
                                    </TableHead>
                                    <TableHead className="bg-slate-50 text-slate-700">
                                      <span className="flex items-center gap-1.5"><Image className="size-3.5 text-slate-400" />Photos</span>
                                    </TableHead>
                                    <TableHead className="bg-slate-50"><span className="sr-only">Remove</span></TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody className="bg-white">
                                  {currentDates.map((date, index) => {
                                    const weekNumber = getWeekNumber(date);
                                    const isFirstOfWeek = index === 0 || getWeekNumber(currentDates[index - 1]) !== weekNumber;
                                    const dateEntries = getSearchFilteredEntries(date);
                                    const wt = weekTotals[weekNumber];

                                    return (
                                      <React.Fragment key={index}>
                                        {/* Week divider */}
                                        {isFirstOfWeek && (
                                          <TableRow className="border-y bg-slate-100/80 hover:bg-slate-100/80">
                                            <TableCell colSpan={COLS} className="px-3 py-1.5">
                                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                                                  <CalendarDays className="size-3.5 text-slate-500" />
                                                  Week {weekNumber}
                                                  <span className="font-normal text-muted-foreground">· {selectedMonth} {WEEK_RANGES[weekNumber][0]}–{WEEK_RANGES[weekNumber][1]}</span>
                                                </span>
                                                <span className="text-xs text-muted-foreground">
                                                  {wt.entries} {wt.entries === 1 ? 'entry' : 'entries'} · <span className="font-semibold tabular-nums text-slate-700">{wt.total}</span> total
                                                </span>
                                              </div>
                                            </TableCell>
                                          </TableRow>
                                        )}

                                        {dateEntries.length === 0 ? (
                                          // A day with no entries: one short row
                                          <TableRow className="hover:bg-slate-50/60">
                                            {renderDateCell(date, weekNumber, 1, false)}
                                            <TableCell colSpan={COLS - 1} className="px-3 py-1.5">
                                              {isReadOnly ? (
                                                <span className="text-xs italic text-muted-foreground">No entries</span>
                                              ) : (
                                                <button
                                                  type="button"
                                                  onClick={() => addDateEntry(date)}
                                                  className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-500 transition-colors hover:border-primary hover:bg-blue-50 hover:text-primary"
                                                >
                                                  <Plus className="size-3.5" />
                                                  Add entry
                                                </button>
                                              )}
                                            </TableCell>
                                          </TableRow>
                                        ) : (
                                          dateEntries.map(({ entry, entryIndex }, filteredIndex) => {
                                            const shouldHighlight =
                                              isViewingUser &&
                                              !!selectedBarangayFilter &&
                                              entry?.barangay === selectedBarangayFilter &&
                                              isEntryCompleteForViewingHighlight(entry);

                                            return (
                                              <TableRow
                                                key={`${date}-${entryIndex}`}
                                                className={shouldHighlight ? 'bg-amber-50 hover:bg-amber-100/70' : 'bg-white hover:bg-slate-50/70'}
                                              >
                                                {filteredIndex === 0 && renderDateCell(date, weekNumber, dateEntries.length, true)}
                                                <TableCell className="table-cell-hover px-2 py-1" data-tooltip={entry.barangay ? entry.barangay.split(',')[0] : ''}>
                                                  <select
                                                    id={`existing-barangay-${date}-${entryIndex}`}
                                                    name={`existing-barangay-${date}-${entryIndex}`}
                                                    disabled={isReadOnly}
                                                    className={cn(CELL_INPUT, !entry.barangay && !isReadOnly && 'border-amber-300')}
                                                    value={entry.barangay}
                                                    onChange={(e) => updateDateData(date, entryIndex, 'barangay', e.target.value)}
                                                    aria-label={`Barangay for ${date}`}
                                                  >
                                                    <option value="">Select barangay</option>
                                                    {barangayOptions}
                                                  </select>
                                                </TableCell>
                                                <TableCell className="table-cell-hover border-r px-2 py-1" data-tooltip={entry.concernType || ''}>
                                                  <select
                                                    id={`existing-concern-type-${date}-${entryIndex}`}
                                                    name={`existing-concern-type-${date}-${entryIndex}`}
                                                    disabled={isReadOnly}
                                                    className={cn(CELL_INPUT, !entry.concernType && !isReadOnly && 'border-amber-300')}
                                                    value={entry.concernType}
                                                    onChange={(e) => updateDateData(date, entryIndex, 'concernType', e.target.value)}
                                                    aria-label={`Concern type for ${date}`}
                                                  >
                                                    <option value="">Select concern type</option>
                                                    {concernOptions}
                                                  </select>
                                                </TableCell>
                                                {[1, 2, 3, 4].map((w) => renderWeekCell(date, entryIndex, entry, w, weekNumber))}
                                                <TableCell className="table-cell-spacing table-cell-hover border-l px-2 py-1" data-tooltip={entry.actionTaken || ''}>
                                                  <input
                                                    id={`existing-action-taken-${date}-${entryIndex}`}
                                                    name={`existing-action-taken-${date}-${entryIndex}`}
                                                    type="text"
                                                    disabled={isReadOnly}
                                                    className={CELL_INPUT}
                                                    placeholder={isReadOnly ? '' : 'What was done?'}
                                                    value={entry.actionTaken}
                                                    onChange={(e) => updateDateData(date, entryIndex, 'actionTaken', e.target.value)}
                                                    aria-label={`Remarks for ${date}`}
                                                  />
                                                </TableCell>
                                                <TableCell className="table-cell-spacing border-l px-2 py-1">
                                                  {renderPhotosCell(date, entryIndex, entry)}
                                                </TableCell>
                                                <TableCell className="px-1 py-1 text-center">
                                                  {!isReadOnly && (
                                                    <Button
                                                      variant="ghost"
                                                      size="icon-xs"
                                                      onClick={() => removeDateEntry(date, entryIndex)}
                                                      className="text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                                      title="Remove this entry"
                                                      aria-label={`Remove entry for ${date}`}
                                                    >
                                                      <X />
                                                    </Button>
                                                  )}
                                                </TableCell>
                                              </TableRow>
                                            );
                                          })
                                        )}
                                      </React.Fragment>
                                    );
                                  })}
                                  <tr>
                                    <td colSpan={COLS} className="h-16"></td>
                                  </tr>
                                </TableBody>
                              </table>
                            </div>

                            {/* Phone view: day sections with easy entry cards */}
                            {(() => {
                              const totalShown = Object.values(weekTotals).reduce((n, wk) => n + wk.entries, 0);
                              const todayIndex = currentDates.findIndex((d) => d === todayLabel);
                              const isFiltering = !!(searchTerm || selectedBarangayFilter);
                              const daysShown = currentDates
                                .map((date, index) => ({ date, index }))
                                .filter(({ date }) => !phoneEntriesOnly || date === todayLabel || getSearchFilteredEntries(date).length > 0);
                              const jumpToToday = () => {
                                const el = document.getElementById(`m-day-${todayIndex}`);
                                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                              };

                              return (
                                <div className={cn('space-y-2 md:hidden', isReadOnly ? 'pb-4' : 'pb-24')}>
                                  {/* Small toolbar: count, jump to today, hide empty days */}
                                  <div className="flex flex-wrap items-center gap-2 pb-1">
                                    <p className="mr-auto text-[13px] text-muted-foreground">
                                      <span className="font-semibold tabular-nums text-slate-900">{totalShown}</span>{' '}
                                      {totalShown === 1 ? 'entry' : 'entries'}{isFiltering ? ' found' : ''}
                                    </p>
                                    {todayIndex >= 0 && (
                                      <Button variant="outline" size="sm" className="h-9 bg-white text-[13px]" onClick={jumpToToday}>
                                        <CalendarDays />
                                        Today
                                      </Button>
                                    )}
                                    <button
                                      type="button"
                                      role="switch"
                                      aria-checked={phoneEntriesOnly}
                                      onClick={() => setPhoneEntriesOnly((v) => !v)}
                                      className="inline-flex h-9 items-center gap-2 rounded-md border bg-white px-2.5 text-[13px] font-medium text-slate-700 shadow-xs"
                                    >
                                      <span className={cn('relative inline-flex h-4 w-7 shrink-0 rounded-full transition-colors', phoneEntriesOnly ? 'bg-primary' : 'bg-slate-300')}>
                                        <span className={cn('absolute top-0.5 size-3 rounded-full bg-white shadow transition-all', phoneEntriesOnly ? 'left-3.5' : 'left-0.5')} />
                                      </span>
                                      Hide empty days
                                    </button>
                                  </div>

                                  {daysShown.length === 0 && (
                                    <EmptyState
                                      className="rounded-xl border bg-white py-10"
                                      icon={FileText}
                                      title={isFiltering ? 'No matching entries' : 'No entries yet this month'}
                                      description={isFiltering ? 'Try another search or barangay.' : 'Turn off "Hide empty days" to add an entry on any day.'}
                                    />
                                  )}

                                  {daysShown.map(({ date, index }, shownIndex) => {
                                    const weekNumber = getWeekNumber(date);
                                    const isFirstOfWeek = shownIndex === 0 || getWeekNumber(daysShown[shownIndex - 1].date) !== weekNumber;
                                    const dateEntries = getSearchFilteredEntries(date);
                                    const wt = weekTotals[weekNumber];
                                    const d = new Date(date);
                                    const valid = !isNaN(d.getTime());
                                    const isToday = date === todayLabel;
                                    const dayLabel = valid ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : date;
                                    const weekdayShort = valid ? d.toLocaleDateString('en-US', { weekday: 'short' }) : '';
                                    const weekdayLong = valid ? d.toLocaleDateString('en-US', { weekday: 'long' }) : '';
                                    const todayBadge = isToday && (
                                      <span className="rounded bg-blue-600 px-1.5 py-px text-[11px] font-semibold text-white">Today</span>
                                    );

                                    return (
                                      <React.Fragment key={index}>
                                        {isFirstOfWeek && (
                                          <div className="flex flex-wrap items-baseline justify-between gap-x-3 px-1 pt-3">
                                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
                                              <CalendarDays className="size-3.5 text-slate-400" />
                                              Week {weekNumber}
                                              <span className="font-normal normal-case tracking-normal text-muted-foreground">· {shortMonth} {WEEK_RANGES[weekNumber][0]}–{WEEK_RANGES[weekNumber][1]}</span>
                                            </span>
                                            <span className="text-xs text-muted-foreground">
                                              {wt.entries} {wt.entries === 1 ? 'entry' : 'entries'} · <span className="font-semibold tabular-nums text-slate-700">{wt.total}</span> total
                                            </span>
                                          </div>
                                        )}

                                        {dateEntries.length === 0 ? (
                                          /* A day with no entries: one small row */
                                          <div
                                            id={`m-day-${index}`}
                                            className={cn(
                                              'flex min-h-11 scroll-mt-32 items-center gap-2 rounded-lg border border-dashed border-slate-200 bg-white/70 py-1 pl-3 pr-1',
                                              isToday && 'border-solid border-blue-300 bg-blue-50/70'
                                            )}
                                          >
                                            <span className="text-sm font-semibold tabular-nums text-slate-800">{dayLabel}</span>
                                            <span className="text-xs text-muted-foreground">{weekdayShort}</span>
                                            {todayBadge}
                                            <div className="ml-auto">
                                              {isReadOnly ? (
                                                <span className="pr-2 text-xs italic text-muted-foreground">No entries</span>
                                              ) : (
                                                <button
                                                  type="button"
                                                  onClick={() => addDateEntry(date)}
                                                  className="inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium text-primary transition-colors hover:bg-blue-50 active:bg-blue-100"
                                                  title={`Add an entry for ${date}`}
                                                >
                                                  <Plus className="size-4" />
                                                  Add entry
                                                </button>
                                              )}
                                            </div>
                                          </div>
                                        ) : (
                                          /* A day with entries: a card with one block per entry */
                                          <section
                                            id={`m-day-${index}`}
                                            className={cn('scroll-mt-32 overflow-hidden rounded-xl border bg-white shadow-xs', isToday && 'border-blue-300 ring-1 ring-blue-200')}
                                          >
                                            <div className={cn('flex items-center gap-2 border-b px-3 py-2', isToday ? 'bg-blue-50' : 'bg-slate-50')}>
                                              <span className="text-[15px] font-semibold text-slate-900">
                                                {weekdayLong ? `${weekdayLong}, ${dayLabel}` : dayLabel}
                                              </span>
                                              {todayBadge}
                                              <span className="ml-auto text-xs tabular-nums text-muted-foreground">
                                                {dateEntries.length} {dateEntries.length === 1 ? 'entry' : 'entries'}
                                              </span>
                                            </div>

                                            <div className="divide-y">
                                              {dateEntries.map(({ entry, entryIndex }, filteredIndex) => {
                                                const shouldHighlight =
                                                  isViewingUser &&
                                                  !!selectedBarangayFilter &&
                                                  entry?.barangay === selectedBarangayFilter &&
                                                  isEntryCompleteForViewingHighlight(entry);
                                                const weekFields = [1, 2, 3, 4].filter((w) => w === weekNumber || toNum(entry[`week${w}`]) > 0);
                                                const incomplete = !isReadOnly && isEntryIncomplete(entry);

                                                return (
                                                  <div
                                                    key={`${date}-${entryIndex}`}
                                                    className={cn('space-y-3 p-3', shouldHighlight && 'bg-amber-50')}
                                                  >
                                                    <div className="flex min-h-9 items-center gap-2">
                                                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                                        Entry {filteredIndex + 1}
                                                      </span>
                                                      {incomplete && (
                                                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-inset ring-amber-200">
                                                          Not complete
                                                        </span>
                                                      )}
                                                      {!isReadOnly && (
                                                        <Button
                                                          variant="ghost"
                                                          size="sm"
                                                          onClick={() => removeDateEntry(date, entryIndex)}
                                                          className="ml-auto h-9 px-2.5 text-[13px] text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                                                          title="Remove this entry"
                                                          aria-label={`Remove entry for ${date}`}
                                                        >
                                                          <X />
                                                          Remove
                                                        </Button>
                                                      )}
                                                    </div>

                                                    <label className="block" htmlFor={`m-existing-barangay-${date}-${entryIndex}`}>
                                                      <span className="mb-1 block text-[13px] font-medium text-slate-700">Barangay</span>
                                                      <select
                                                        id={`m-existing-barangay-${date}-${entryIndex}`}
                                                        name={`m-existing-barangay-${date}-${entryIndex}`}
                                                        disabled={isReadOnly}
                                                        className={cn(CELL_INPUT, 'h-10 rounded-lg', !entry.barangay && !isReadOnly && 'border-amber-300 bg-amber-50/40')}
                                                        value={entry.barangay}
                                                        onChange={(e) => updateDateData(date, entryIndex, 'barangay', e.target.value)}
                                                        aria-label={`Barangay for ${date}`}
                                                      >
                                                        <option value="">Select barangay</option>
                                                        {barangayOptions}
                                                      </select>
                                                    </label>

                                                    <label className="block" htmlFor={`m-existing-concern-type-${date}-${entryIndex}`}>
                                                      <span className="mb-1 block text-[13px] font-medium text-slate-700">Type of concern</span>
                                                      <select
                                                        id={`m-existing-concern-type-${date}-${entryIndex}`}
                                                        name={`m-existing-concern-type-${date}-${entryIndex}`}
                                                        disabled={isReadOnly}
                                                        className={cn(CELL_INPUT, 'h-10 rounded-lg', !entry.concernType && !isReadOnly && 'border-amber-300 bg-amber-50/40')}
                                                        value={entry.concernType}
                                                        onChange={(e) => updateDateData(date, entryIndex, 'concernType', e.target.value)}
                                                        aria-label={`Concern type for ${date}`}
                                                      >
                                                        <option value="">Select concern type</option>
                                                        {concernOptions}
                                                      </select>
                                                    </label>

                                                    <div className="flex flex-wrap gap-2">
                                                      {weekFields.map((w) => {
                                                        const field = `week${w}`;
                                                        const isOwnWeek = w === weekNumber;
                                                        return (
                                                          <label key={w} className="w-[calc(50%-0.25rem)]" htmlFor={`m-existing-week${w}-${date}-${entryIndex}`}>
                                                            <span className={cn('mb-1 block text-[13px] font-medium', isOwnWeek ? 'text-slate-700' : 'text-amber-700')}>
                                                              {isOwnWeek ? 'Number of cases' : `Week ${w} (saved)`}
                                                              <span className="block text-[11px] font-normal text-muted-foreground">
                                                                Week {w} · {shortMonth} {WEEK_RANGES[w][0]}–{WEEK_RANGES[w][1]}
                                                              </span>
                                                            </span>
                                                            <input
                                                              id={`m-existing-week${w}-${date}-${entryIndex}`}
                                                              name={`m-existing-week${w}-${date}-${entryIndex}`}
                                                              type="number"
                                                              inputMode="numeric"
                                                              min="0"
                                                              step="1"
                                                              disabled={isReadOnly}
                                                              className={cn(CELL_NUMBER, 'h-10 rounded-lg', isOwnWeek ? 'border-blue-200 bg-blue-50/50' : 'border-amber-300 bg-amber-50/60')}
                                                              placeholder="0"
                                                              value={entry[field]}
                                                              onChange={(e) => updateDateData(date, entryIndex, field, e.target.value)}
                                                              title={isOwnWeek ? `Number of cases — Week ${w}` : `Saved under Week ${w} (this date is in Week ${weekNumber})`}
                                                              aria-label={`Week ${w} count for ${date}`}
                                                            />
                                                          </label>
                                                        );
                                                      })}
                                                    </div>

                                                    <label className="block" htmlFor={`m-existing-action-taken-${date}-${entryIndex}`}>
                                                      <span className="mb-1 block text-[13px] font-medium text-slate-700">Remarks</span>
                                                      <input
                                                        id={`m-existing-action-taken-${date}-${entryIndex}`}
                                                        name={`m-existing-action-taken-${date}-${entryIndex}`}
                                                        type="text"
                                                        disabled={isReadOnly}
                                                        className={cn(CELL_INPUT, 'h-10 rounded-lg')}
                                                        placeholder={isReadOnly ? '' : 'What was done?'}
                                                        value={entry.actionTaken}
                                                        onChange={(e) => updateDateData(date, entryIndex, 'actionTaken', e.target.value)}
                                                        aria-label={`Remarks for ${date}`}
                                                      />
                                                    </label>

                                                    {(!isReadOnly || hasPhotos(entry) || hasAfterWithRemarks(entry)) && (
                                                      <div className="rounded-lg bg-slate-50 p-2.5">
                                                        <span className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-slate-700">
                                                          <Image className="size-4 text-slate-400" />
                                                          Before &amp; after photos
                                                        </span>
                                                        {renderPhotosCell(date, entryIndex, entry, true)}
                                                        {!hasPhotos(entry) && incomplete && (
                                                          <p className="mt-1.5 text-xs text-muted-foreground">Fill in barangay, concern, number of cases and remarks first.</p>
                                                        )}
                                                      </div>
                                                    )}
                                                  </div>
                                                );
                                              })}
                                            </div>

                                            {!isReadOnly && (
                                              <div className="border-t p-2.5">
                                                <button
                                                  type="button"
                                                  onClick={() => addDateEntry(date)}
                                                  className="flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 text-sm font-medium text-primary transition-colors hover:border-primary hover:bg-blue-50 active:bg-blue-100"
                                                  title={`Add another entry for ${date}`}
                                                >
                                                  <Plus className="size-4" />
                                                  Add another entry
                                                </button>
                                              </div>
                                            )}
                                          </section>
                                        )}
                                      </React.Fragment>
                                    );
                                  })}
                                </div>
                              );
                            })()}

                            {/* Phone: floating Save data button so it is always within reach */}
                            {!isReadOnly && (
                              <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 flex items-center justify-end gap-2 px-4 md:hidden">
                                {hasUnsavedChanges && !isLoadingWeeklyReports && (
                                  <span className="pointer-events-none inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50/95 px-3 py-1.5 text-xs font-medium text-amber-800 shadow-md">
                                    <span className="size-2 rounded-full bg-amber-500" />
                                    Unsaved changes
                                  </span>
                                )}
                                <Button
                                  onClick={() => handleSaveWeeklyReport(false)}
                                  disabled={isLoadingWeeklyReports || !selectedMonth || !selectedYear || !activeMunicipalityTab}
                                  className="pointer-events-auto h-12 rounded-full px-5 text-[15px] shadow-lg"
                                  title="Save current data to Firestore for cross-device sync"
                                >
                                  {isLoadingWeeklyReports ? <Loader2 className="animate-spin" /> : <Save />}
                                  Save data
                                </Button>
                              </div>
                            )}
                            </>
                          );
                        })()}
                      </Card>
                    </div>
                  </div>
              </div>
            )}

            {/* Barangay Management Section */}
            {activeTab === "barangays" && (
              <div className="space-y-6">
                {/* Statistics */}
                {importedBarangays.length > 0 && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 max-sm:grid-cols-3 max-sm:gap-2 max-sm:[&_[data-slot=card-content]]:p-3 max-sm:[&_[data-slot=card-content]>div>div:last-child]:hidden">
                    <StatCard label="Total Barangays" value={importedBarangays.length} icon={MapPinIcon} tone="blue" />
                    <StatCard label="Municipalities" value={new Set(importedBarangays.map(b => b.municipality)).size} icon={Building2} tone="emerald" />
                    <StatCard label="Districts" value={new Set(importedBarangays.map(b => b.district)).size} icon={Activity} tone="violet" />
                  </div>
                )}

                {/* Municipality Totals Section */}
                <Card>
                  <CardHeader>
                    <SectionTitle icon={Users} tone="emerald" title="Barangay Totals per Municipality" description="Number of barangays imported per municipality" />
                  </CardHeader>
                  <CardContent>
                    {isLoadingBarangays ? (
                      <div className="flex flex-col items-center justify-center py-8 text-sm text-muted-foreground">
                        <Loader2 className="mb-3 size-8 animate-spin text-primary" />
                        <p>Loading barangays from database...</p>
                      </div>
                    ) : importedBarangays.length === 0 ? (
                      <EmptyState
                        icon={Building2}
                        title="No barangays imported yet"
                        description="Import barangays to see municipality totals"
                      />
                    ) : (
                      <div className="space-y-6">
                        {Object.keys(municipalitiesByDistrict).map((district) => {
                          const districtBarangays = importedBarangays.filter(brgy => brgy.district === district);
                          const municipalityCounts = districtBarangays.reduce((acc, barangay) => {
                            acc[barangay.municipality] = (acc[barangay.municipality] || 0) + 1;
                            return acc;
                          }, {});

                          return (
                            <div key={district}>
                              <h4 className="mb-3 text-sm font-semibold text-slate-800">
                                <Dot tone="blue">{district}</Dot>
                              </h4>
                              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 max-sm:grid-cols-2 max-sm:gap-2">
                                {municipalitiesByDistrict[district].map((municipality) => (
                                  <div key={municipality} className="rounded-xl border bg-white p-4 transition-colors hover:border-slate-300 max-sm:p-3">
                                    <div className="flex items-center justify-between">
                                      <div>
                                        <h5 className="text-sm font-semibold text-slate-900">{municipality}</h5>
                                        <p className="mt-0.5 text-xs text-muted-foreground">Total Barangays</p>
                                      </div>
                                      <div className="text-right">
                                        <div className="text-2xl font-bold tabular-nums text-slate-900">{municipalityCounts[municipality] || 0}</div>
                                        <div className="text-xs text-muted-foreground">barangays</div>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  {/* Import Section */}
                  <Card>
                    <CardHeader>
                      <SectionTitle icon={Upload} tone="blue" title="Import Barangays" description="Add barangays for a municipality" />
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="district-select">Select District</Label>
                        <select
                          id="district-select"
                          value={selectedDistrict}
                          onChange={(e) => setSelectedDistrict(e.target.value)}
                          className={NATIVE_SELECT}
                        >
                          <option value="">Choose district</option>
                          {Object.keys(municipalitiesByDistrict).map((district) => (
                            <option key={district} value={district}>
                              {district}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="municipality-select">Select Municipality</Label>
                        <select
                          id="municipality-select"
                          value={selectedMunicipality}
                          onChange={(e) => setSelectedMunicipality(e.target.value)}
                          disabled={!selectedDistrict}
                          className={NATIVE_SELECT}
                        >
                          <option value="">Choose municipality</option>
                          {selectedDistrict && municipalitiesByDistrict[selectedDistrict]?.map((municipality) => (
                            <option key={municipality} value={municipality}>
                              {municipality}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="barangay-data">Barangay Names</Label>
                        <Textarea
                          id="barangay-data"
                          name="barangay-data"
                          placeholder="Enter barangay names separated by commas or new lines&#10;Example:&#10;Barangay 1&#10;Barangay 2&#10;Barangay 3"
                          value={barangayData}
                          onChange={(e) => setBarangayData(e.target.value)}
                          className="min-h-32 resize-y text-sm"
                        />
                      </div>

                      <Button
                        onClick={handleBarangayImport}
                        disabled={isImporting || !selectedDistrict || !selectedMunicipality || !barangayData.trim()}
                        className="w-full"
                      >
                        {isImporting ? (
                          <>
                            <Loader2 className="animate-spin" />
                            Importing...
                          </>
                        ) : (
                          <>
                            <Upload />
                            Import Barangays
                          </>
                        )}
                      </Button>
                    </CardContent>
                  </Card>

                  {/* Barangays List Section */}
                  <Card>
                    <CardHeader className="gap-4">
                      {/* Header with title and count */}
                      <SectionTitle
                        icon={Building2}
                        tone="violet"
                        title="Imported Barangays"
                        description={
                          barangayFilterMunicipality
                            ? `${getSortedBarangays().length} of ${importedBarangays.length} barangays (${barangayFilterMunicipality})`
                            : `${importedBarangays.length} barangays across ${Object.keys(getGroupedBarangays()).length} municipalities`
                        }
                      />

                      {/* Controls and Actions */}
                      {importedBarangays.length > 0 && (
                        <div className="flex flex-col gap-3">
                          {/* Filter and Sort Controls */}
                          <div className="flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                            <div className="flex w-full items-center gap-2 sm:w-auto">
                              <span className="shrink-0 text-xs font-medium text-muted-foreground">Filter:</span>
                              <Select
                                value={barangayFilterMunicipality || '__all__'}
                                onValueChange={(v) => setBarangayFilterMunicipality(v === '__all__' ? '' : v)}
                              >
                                <SelectTrigger size="sm" className="h-9 w-full min-w-0 sm:h-8 sm:w-48">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="__all__">All Municipalities</SelectItem>
                                  {getUniqueMunicipalities().map(municipality => (
                                    <SelectItem key={municipality} value={municipality}>{municipality}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-medium text-muted-foreground">Sort by:</span>
                              <Select value={barangaySortBy} onValueChange={(v) => handleBarangaySort(v)}>
                                <SelectTrigger size="sm" className="h-8 w-36 max-sm:h-9">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="name">Name</SelectItem>
                                  <SelectItem value="municipality">Municipality</SelectItem>
                                  <SelectItem value="district">District</SelectItem>
                                  <SelectItem value="importedAt">Import Date</SelectItem>
                                </SelectContent>
                              </Select>
                              <Button
                                variant="outline"
                                size="icon-sm"
                                onClick={() => setBarangaySortOrder(barangaySortOrder === 'asc' ? 'desc' : 'asc')}
                                title={`Sort ${barangaySortOrder === 'asc' ? 'Descending' : 'Ascending'}`}
                              >
                                {barangaySortOrder === 'asc' ? (
                                  <ChevronUp />
                                ) : (
                                  <ChevronDown />
                                )}
                              </Button>
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex flex-wrap gap-2 max-sm:[&>button]:h-9">
                            <Button
                              variant={selectedBarangays.length === importedBarangays.length ? 'secondary' : 'outline'}
                              size="sm"
                              onClick={handleSelectAllBarangays}
                            >
                              <CheckCircle />
                              {selectedBarangays.length === importedBarangays.length ? 'Deselect All' : 'Select All'}
                            </Button>
                            {selectedBarangays.length > 0 && (
                              <>
                                <Button variant="outline" size="sm" onClick={handleEditSelectedBarangays}>
                                  <FileText />
                                  Edit Selected
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={handleRemoveSelectedBarangays}
                                  className="border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                                >
                                  <AlertTriangle />
                                  Remove Selected ({selectedBarangays.length})
                                </Button>
                              </>
                            )}
                            <Button variant="outline" size="sm" onClick={handleExportBarangays}>
                              <Download />
                              Export CSV
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={handleEditSelectedBarangays}
                              disabled={selectedBarangays.length === 0}
                            >
                              <Edit />
                              Edit Selected ({selectedBarangays.length})
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={handleClearSelectedBarangays}
                              disabled={selectedBarangays.length === 0}
                              className="text-amber-700 hover:bg-amber-50 hover:text-amber-800"
                            >
                              <X />
                              Clear Selected ({selectedBarangays.length})
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={handleClearBarangays}
                              className="border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                            >
                              <AlertTriangle />
                              Clear All
                            </Button>
                          </div>
                        </div>
                      )}
                    </CardHeader>
                    <CardContent>
                      {isLoadingBarangays ? (
                        <div className="flex flex-col items-center justify-center py-8 text-sm text-muted-foreground">
                          <Loader2 className="mb-3 size-8 animate-spin text-primary" />
                          <p>Loading barangays from database...</p>
                        </div>
                      ) : importedBarangays.length === 0 ? (
                        <EmptyState
                          icon={Building2}
                          title="No barangays imported yet"
                          description="Use the import form to add barangays"
                        />
                      ) : (
                        <div className="max-h-96 space-y-3 overflow-y-auto pr-1 max-md:max-h-none max-md:overflow-visible max-md:pr-0">
                          {/* Expand/Collapse All Controls */}
                          <div className="flex items-center justify-between border-b pb-2">
                            <div className="flex items-center gap-1.5">
                              <Button variant="secondary" size="xs" className="max-sm:h-9 max-sm:px-3" onClick={expandAllMunicipalities}>
                                Expand All
                              </Button>
                              <Button variant="ghost" size="xs" className="max-sm:h-9 max-sm:px-3" onClick={collapseAllMunicipalities}>
                                Collapse All
                              </Button>
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {Object.keys(getGroupedBarangays()).length} municipalities
                            </div>
                          </div>

                          {/* Grouped Barangays by Municipality */}
                          {Object.entries(getGroupedBarangays()).map(([municipality, barangays]) => {
                            const isExpanded = expandedMunicipalities.has(municipality);
                            const isAllSelected = barangays.every(barangay => selectedBarangays.includes(barangay.id));
                            const isSomeSelected = barangays.some(barangay => selectedBarangays.includes(barangay.id));

                            return (
                              <div key={municipality} className="overflow-hidden rounded-xl border">
                                {/* Municipality Header */}
                                <div
                                  className="cursor-pointer bg-slate-50/60 px-4 py-3 transition-colors hover:bg-slate-100"
                                  onClick={() => toggleMunicipality(municipality)}
                                >
                                  <div className="flex items-center justify-between gap-3">
                                    <div className="flex min-w-0 items-center gap-3">
                                      <input
                                        id={`select-all-barangays-${municipality}`}
                                        name={`select-all-barangays-${municipality}`}
                                        type="checkbox"
                                        checked={isAllSelected}
                                        ref={(input) => {
                                          if (input) input.indeterminate = isSomeSelected && !isAllSelected;
                                        }}
                                        onChange={(e) => {
                                          e.stopPropagation();
                                          barangays.forEach(barangay => {
                                            handleBarangaySelection(barangay.id, e.target.checked);
                                          });
                                        }}
                                        className={CHECKBOX}
                                      />
                                      <Building2 className="size-4 shrink-0 text-slate-400" />
                                      <div className="min-w-0">
                                        <div className="text-sm font-semibold text-slate-900">{municipality}</div>
                                        <div className="text-xs text-muted-foreground">
                                          {barangays.length} barangay{barangays.length !== 1 ? 's' : ''}
                                        </div>
                                      </div>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-2">
                                      <Badge variant="secondary" className="hidden font-medium sm:inline-flex">
                                        {barangays[0]?.district || 'Unknown District'}
                                      </Badge>
                                      {isExpanded ? (
                                        <ChevronDown className="size-4 text-slate-400" />
                                      ) : (
                                        <ChevronRight className="size-4 text-slate-400" />
                                      )}
                                    </div>
                                  </div>
                                </div>

                                {/* Barangays List */}
                                {isExpanded && (
                                  <div className="divide-y bg-white">
                                    {barangays.map((barangay) => {
                                      const isSelected = selectedBarangays.includes(barangay.id);
                                      return (
                                        <div
                                          key={barangay.id}
                                          className={`flex items-center justify-between gap-3 border-l-2 px-4 py-2.5 transition-colors ${isSelected
                                            ? 'border-l-primary bg-blue-50/60'
                                            : 'border-l-transparent hover:bg-slate-50'
                                            }`}
                                        >
                                          <div className="flex min-w-0 items-center gap-3">
                                            <input
                                              id={`barangay-${barangay.id}`}
                                              name={`barangay-${barangay.id}`}
                                              type="checkbox"
                                              checked={isSelected}
                                              onChange={(e) => handleBarangaySelection(barangay.id, e.target.checked)}
                                              className={CHECKBOX}
                                            />
                                            <MapPinIcon className="size-4 shrink-0 text-slate-400" />
                                            <div className="min-w-0">
                                              <label htmlFor={`barangay-${barangay.id}`} className="block cursor-pointer truncate text-sm font-medium text-slate-900">{barangay.name}</label>
                                              <div className="text-xs text-muted-foreground">
                                                {barangay.district}
                                              </div>
                                            </div>
                                          </div>
                                          <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                                            {new Date(barangay.importedAt).toLocaleDateString()}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Edit Barangay Modal */}
                  <Dialog
                    open={Boolean(isEditingBarangays && editingBarangay)}
                    onOpenChange={(open) => { if (!open) handleCancelEdit(); }}
                  >
                    {isEditingBarangays && editingBarangay && (
                      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
                        <DialogHeader>
                          <DialogTitle>
                            {editingBarangay.isBulkEdit ? `Edit ${editingBarangay.selectedIds.length} Selected Barangays` : 'Edit Barangay'}
                          </DialogTitle>
                          <DialogDescription>Update the name, district and municipality.</DialogDescription>
                        </DialogHeader>

                        <div className="space-y-4">
                          <div className="space-y-1.5">
                            <Label htmlFor="edit-barangay-name">
                              {editingBarangay.isBulkEdit ? 'Barangay Names (comma-separated)' : 'Barangay Name'}
                            </Label>
                            <Input
                              id="edit-barangay-name"
                              name="edit-barangay-name"
                              type="text"
                              value={editingBarangay.name}
                              onChange={(e) => setEditingBarangay({ ...editingBarangay, name: e.target.value })}
                              placeholder={editingBarangay.isBulkEdit ? "Enter barangay names separated by commas" : "Enter barangay name"}
                            />
                            {editingBarangay.isBulkEdit && (
                              <p className="text-xs text-muted-foreground">
                                Separate multiple barangay names with commas. All selected barangays will be updated with the same municipality and district.
                              </p>
                            )}
                          </div>

                          <div className="space-y-1.5">
                            <Label htmlFor="edit-barangay-district">District</Label>
                            <select
                              id="edit-barangay-district"
                              name="edit-barangay-district"
                              value={editingBarangay.district}
                              onChange={(e) => setEditingBarangay({ ...editingBarangay, district: e.target.value })}
                              className={NATIVE_SELECT}
                            >
                              {Object.keys(municipalitiesByDistrict).map((district) => (
                                <option key={district} value={district}>
                                  {district}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="space-y-1.5">
                            <Label htmlFor="edit-barangay-municipality">Municipality</Label>
                            <select
                              id="edit-barangay-municipality"
                              name="edit-barangay-municipality"
                              value={editingBarangay.municipality}
                              onChange={(e) => setEditingBarangay({ ...editingBarangay, municipality: e.target.value })}
                              className={NATIVE_SELECT}
                            >
                              {editingBarangay.district && municipalitiesByDistrict[editingBarangay.district]?.map((municipality) => (
                                <option key={municipality} value={municipality}>
                                  {municipality}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <DialogFooter className="max-sm:[&>button]:h-11">
                          <Button variant="outline" onClick={handleCancelEdit}>
                            Cancel
                          </Button>
                          <Button onClick={handleSaveEditedBarangay}>
                            <CheckCircle />
                            Save Changes
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    )}
                  </Dialog>
                </div>
              </div>
            )}

            {/* Edit Concern Type Modal */}
            <Dialog
              open={Boolean(isEditingConcernTypes && editingConcernType)}
              onOpenChange={(open) => { if (!open) setIsEditingConcernTypes(false); }}
            >
              {isEditingConcernTypes && editingConcernType && (
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>
                      {editingConcernType.isBulkEdit ? `Edit ${editingConcernType.selectedIds.length} Selected Concern Types` : 'Edit Concern Type'}
                    </DialogTitle>
                    <DialogDescription>Update the name, district and municipality.</DialogDescription>
                  </DialogHeader>

                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="edit-concern-type-name">
                        {editingConcernType.isBulkEdit ? 'Concern Type Names (comma-separated)' : 'Concern Type Name'}
                      </Label>
                      <Input
                        id="edit-concern-type-name"
                        name="edit-concern-type-name"
                        type="text"
                        value={editingConcernType.name}
                        onChange={(e) => setEditingConcernType({ ...editingConcernType, name: e.target.value })}
                        placeholder={editingConcernType.isBulkEdit ? "Enter concern type names separated by commas" : "Enter concern type name"}
                      />
                      {editingConcernType.isBulkEdit && (
                        <p className="text-xs text-muted-foreground">
                          Separate multiple concern type names with commas. All selected concern types will be updated with the same municipality and district.
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="edit-concern-type-district">District</Label>
                      <select
                        id="edit-concern-type-district"
                        name="edit-concern-type-district"
                        value={editingConcernType.district}
                        onChange={(e) => setEditingConcernType({ ...editingConcernType, district: e.target.value })}
                        className={NATIVE_SELECT}
                      >
                        {Object.keys(municipalitiesByDistrict).map((district) => (
                          <option key={district} value={district}>
                            {district}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="edit-concern-type-municipality">Municipality</Label>
                      <select
                        id="edit-concern-type-municipality"
                        name="edit-concern-type-municipality"
                        value={editingConcernType.municipality}
                        onChange={(e) => setEditingConcernType({ ...editingConcernType, municipality: e.target.value })}
                        className={NATIVE_SELECT}
                      >
                        {editingConcernType.district && municipalitiesByDistrict[editingConcernType.district]?.map((municipality) => (
                          <option key={municipality} value={municipality}>
                            {municipality}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <DialogFooter className="max-sm:[&>button]:h-11">
                    <Button variant="outline" onClick={() => setIsEditingConcernTypes(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleSaveEditedConcernType}>
                      <CheckCircle />
                      Save Changes
                    </Button>
                  </DialogFooter>
                </DialogContent>
              )}
            </Dialog>

            {/* Type of Concern Management Section */}
            {activeTab === "concern-types" && (() => {
              const isMunicipalUser = !isAdmin && !!userMunicipality;
              const sorted = getSortedConcernTypes();
              const q = concernTypeSearch.trim().toLowerCase();
              const visible = q
                ? sorted.filter((t) => `${t.name} ${t.municipality} ${t.district}`.toLowerCase().includes(q))
                : sorted;
              const grouped = visible.reduce((acc, t) => {
                (acc[t.municipality] = acc[t.municipality] || []).push(t);
                return acc;
              }, {});
              const visibleIds = visible.map((t) => t.id);
              const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedConcernTypes.includes(id));
              const countsByMunicipality = importedConcernTypes.reduce((acc, t) => {
                acc[t.municipality] = (acc[t.municipality] || 0) + 1;
                return acc;
              }, {});
              const municipalitiesWithTypes = Object.keys(countsByMunicipality).length;
              const SORTS = [
                { value: 'name:asc', label: 'Name A–Z' },
                { value: 'name:desc', label: 'Name Z–A' },
                { value: 'importedAt:desc', label: 'Newest first' },
                { value: 'importedAt:asc', label: 'Oldest first' },
                ...(isAdmin ? [
                  { value: 'municipality:asc', label: 'Municipality' },
                  { value: 'district:asc', label: 'District' },
                ] : []),
              ];
              const sortValue = `${concernTypeSortBy}:${concernTypeSortOrder}`;
              const formatDate = (iso) => {
                const d = new Date(iso);
                return isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
              };
              const toggleAllVisible = () => {
                if (allVisibleSelected) {
                  setSelectedConcernTypes(selectedConcernTypes.filter((id) => !visibleIds.includes(id)));
                } else {
                  setSelectedConcernTypes([...new Set([...selectedConcernTypes, ...visibleIds])]);
                }
              };
              const renderTypeRow = (type) => {
                const isSelected = selectedConcernTypes.includes(type.id);
                return (
                  <li key={type.id}>
                    <label
                      htmlFor={`concern-type-${type.id}`}
                      className={cn(
                        'flex cursor-pointer items-center gap-3 px-4 py-2.5 transition-colors max-sm:min-h-12',
                        isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                      )}
                    >
                      {!isReadOnly && (
                        <input
                          id={`concern-type-${type.id}`}
                          name={`concern-type-${type.id}`}
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => handleConcernTypeSelection(type.id, e.target.checked)}
                          className={CHECKBOX}
                        />
                      )}
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-amber-50 text-amber-600 ring-1 ring-inset ring-amber-100">
                        <AlertTriangle className="size-3.5" />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900" title={type.name}>{type.name}</span>
                      {!isMunicipalUser && !concernTypeFilterMunicipality && (
                        <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">{type.municipality}</span>
                      )}
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground max-sm:hidden">{formatDate(type.importedAt)}</span>
                    </label>
                  </li>
                );
              };

              return (
                <div className="space-y-4">
                  {/* Summary */}
                  <Card className="gap-0 py-0">
                    <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between max-md:gap-3 max-md:p-4">
                      <div className="flex items-start gap-3">
                        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-inset ring-amber-100">
                          <AlertTriangle className="size-5" />
                        </div>
                        <div>
                          <h2 className="text-base font-semibold text-slate-900">Concern types</h2>
                          <p className="text-sm text-muted-foreground">
                            {isMunicipalUser
                              ? <>The concerns you can choose in the Weekly Report for <span className="font-medium text-slate-700">{userMunicipality}</span>.</>
                              : 'The concerns each municipality can choose in the Weekly Report.'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="rounded-xl border bg-slate-50 px-4 py-2 text-center">
                          <div className="text-2xl font-bold tabular-nums text-slate-900">{isMunicipalUser ? sorted.length : importedConcernTypes.length}</div>
                          <div className="text-xs text-muted-foreground">concern types</div>
                        </div>
                        {isAdmin && (
                          <div className="rounded-xl border bg-slate-50 px-4 py-2 text-center">
                            <div className="text-2xl font-bold tabular-nums text-slate-900">{municipalitiesWithTypes}<span className="text-sm font-medium text-muted-foreground">/12</span></div>
                            <div className="text-xs text-muted-foreground">municipalities set up</div>
                          </div>
                        )}
                      </div>
                    </CardContent>

                    {/* Admin: municipalities as filter chips with their counts */}
                    {isAdmin && importedConcernTypes.length > 0 && (
                      <div className="space-y-2 border-t px-5 py-4">
                        {Object.keys(municipalitiesByDistrict).map((district) => (
                          <div key={district} className="flex flex-wrap items-center gap-1.5">
                            <span className="w-full shrink-0 text-xs font-semibold text-slate-500 sm:w-24">{district}</span>
                            {municipalitiesByDistrict[district].map((m) => {
                              const n = countsByMunicipality[m] || 0;
                              const active = concernTypeFilterMunicipality === m;
                              return (
                                <button
                                  key={m}
                                  type="button"
                                  onClick={() => setConcernTypeFilterMunicipality(active ? '' : m)}
                                  className={cn(
                                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors max-sm:min-h-9 max-sm:text-[13px]',
                                    active
                                      ? 'border-amber-300 bg-amber-50 text-amber-800'
                                      : n
                                        ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                        : 'border-dashed border-slate-200 bg-white text-slate-400 hover:bg-slate-50'
                                  )}
                                  title={active ? 'Show all municipalities' : `Show only ${m}`}
                                >
                                  {m}
                                  <span className={cn('rounded-full px-1.5 text-[10px] font-semibold tabular-nums', n ? 'bg-slate-100 text-slate-700' : 'bg-slate-50 text-slate-400')}>{n}</span>
                                </button>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>

                  <div className={cn('grid grid-cols-1 gap-4', !isReadOnly && 'lg:grid-cols-[minmax(0,1fr)_340px]')}>
                    {/* List */}
                    <Card className="gap-0 overflow-hidden py-0">
                      <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center">
                        <div className="flex w-full items-center gap-2 sm:contents">
                          <SearchInput
                            value={concernTypeSearch}
                            onChange={setConcernTypeSearch}
                            placeholder="Search concern types…"
                            className="sm:max-w-xs"
                          />
                          {!isReadOnly && (
                            <Button
                              className="h-10 shrink-0 sm:hidden"
                              onClick={() => {
                                document.getElementById('cc-add-concern-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                setTimeout(() => document.getElementById('concern-type-data')?.focus({ preventScroll: true }), 400);
                              }}
                            >
                              <Plus />
                              Add
                            </Button>
                          )}
                        </div>
                        <div className="flex flex-1 flex-wrap items-center gap-2 sm:justify-end">
                          {concernTypeFilterMunicipality && isAdmin && (
                            <button
                              type="button"
                              onClick={() => setConcernTypeFilterMunicipality('')}
                              className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100"
                            >
                              {concernTypeFilterMunicipality}
                              <X className="size-3" />
                            </button>
                          )}
                          <Select
                            value={SORTS.some((s) => s.value === sortValue) ? sortValue : 'name:asc'}
                            onValueChange={(v) => {
                              const [by, order] = v.split(':');
                              setConcernTypeSortBy(by);
                              setConcernTypeSortOrder(order);
                            }}
                          >
                            <SelectTrigger size="sm" className="h-8 w-40 max-sm:h-9 max-sm:min-w-0 max-sm:flex-1" aria-label="Sort concern types">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {SORTS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                            </SelectContent>
                          </Select>
                          {isAdmin && (
                            <Button variant="outline" size="sm" className="max-sm:h-9" onClick={handleExportConcernTypesCSV}>
                              <Download />
                              Export CSV
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* Selection bar */}
                      {!isReadOnly && visible.length > 0 && (
                        <div className={cn('flex flex-wrap items-center gap-2 border-b px-4 py-2', selectedConcernTypes.length ? 'bg-blue-50/70' : 'bg-slate-50/60')}>
                          <label className="flex min-h-9 cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 sm:min-h-0">
                            <input type="checkbox" checked={allVisibleSelected} onChange={toggleAllVisible} className={CHECKBOX} />
                            {selectedConcernTypes.length ? `${selectedConcernTypes.length} selected` : 'Select all'}
                          </label>
                          {selectedConcernTypes.length > 0 && (
                            <div className="ml-auto flex items-center gap-1.5">
                              <Button variant="outline" size="sm" className="h-9 bg-white sm:h-7" onClick={handleEditSelectedConcernTypes}>
                                <Edit />
                                Edit
                              </Button>
                              <Button variant="ghost" size="sm" className="h-9 sm:h-7" onClick={handleClearSelectedConcernTypes}>
                                Cancel
                              </Button>
                            </div>
                          )}
                        </div>
                      )}

                      {isLoadingConcernTypes ? (
                        <div className="flex flex-col items-center justify-center py-12 text-sm text-muted-foreground">
                          <Loader2 className="mb-3 size-7 animate-spin text-primary" />
                          Loading concern types…
                        </div>
                      ) : sorted.length === 0 ? (
                        <EmptyState
                          icon={AlertTriangle}
                          title={isMunicipalUser ? `No concern types for ${userMunicipality} yet` : 'No concern types yet'}
                          description={isReadOnly ? 'Concern types will show here once added.' : 'Add them with the form on the right.'}
                        />
                      ) : visible.length === 0 ? (
                        <EmptyState icon={AlertTriangle} title="No matches" description={`Nothing matches "${concernTypeSearch}".`} />
                      ) : isMunicipalUser || concernTypeFilterMunicipality ? (
                        <ul className="max-h-[560px] divide-y overflow-y-auto max-md:max-h-none max-md:overflow-visible">
                          {visible.map(renderTypeRow)}
                        </ul>
                      ) : (
                        <div className="max-h-[560px] overflow-y-auto max-md:max-h-none max-md:overflow-visible">
                          {Object.entries(grouped).map(([municipality, types]) => (
                            <section key={municipality}>
                              <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-y bg-slate-50 px-4 py-1.5">
                                <span className="text-xs font-semibold text-slate-700">{municipality}</span>
                                <span className="text-[11px] text-muted-foreground">{types[0]?.district} · {types.length} type{types.length === 1 ? '' : 's'}</span>
                              </div>
                              <ul className="divide-y">{types.map(renderTypeRow)}</ul>
                            </section>
                          ))}
                        </div>
                      )}

                      {visible.length > 0 && (
                        <div className="border-t bg-slate-50/60 px-4 py-2 text-xs text-muted-foreground">
                          Showing {visible.length} of {sorted.length} concern type{sorted.length === 1 ? '' : 's'}
                        </div>
                      )}
                    </Card>

                    {/* Add form */}
                    {!isReadOnly && (
                      <Card id="cc-add-concern-form" className="h-fit scroll-mt-4 gap-0 py-0 lg:sticky lg:top-4">
                        <div className="border-b p-4">
                          <SectionTitle icon={Plus} tone="blue" title="Add concern types" description="One per line, or separated by commas" />
                        </div>
                        <div className="space-y-4 p-4">
                          {userMunicipality ? (
                            <div className="flex items-center gap-2 rounded-lg border bg-slate-50 px-3 py-2 text-xs text-slate-600">
                              <MapPin className="size-3.5 text-slate-400" />
                              Adding to <span className="font-semibold text-slate-900">{selectedMunicipality || userMunicipality}</span>
                              {selectedDistrict && <span className="text-muted-foreground">· {selectedDistrict}</span>}
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              <div className="space-y-1.5">
                                <Label htmlFor="concern-district-select" className="text-xs">District</Label>
                                <select
                                  id="concern-district-select"
                                  value={selectedDistrict}
                                  onChange={(e) => setSelectedDistrict(e.target.value)}
                                  className={NATIVE_SELECT}
                                >
                                  <option value="">Choose…</option>
                                  {Object.keys(municipalitiesByDistrict).map((district) => (
                                    <option key={district} value={district}>{district}</option>
                                  ))}
                                </select>
                              </div>
                              <div className="space-y-1.5">
                                <Label htmlFor="concern-municipality-select" className="text-xs">Municipality</Label>
                                <select
                                  id="concern-municipality-select"
                                  value={selectedMunicipality}
                                  onChange={(e) => setSelectedMunicipality(e.target.value)}
                                  disabled={!selectedDistrict}
                                  className={NATIVE_SELECT}
                                >
                                  <option value="">Choose…</option>
                                  {selectedDistrict && municipalitiesByDistrict[selectedDistrict]?.map((municipality) => (
                                    <option key={municipality} value={municipality}>{municipality}</option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          )}

                          <div className="space-y-1.5">
                            <Label htmlFor="concern-type-data" className="text-xs">Concern types</Label>
                            <Textarea
                              id="concern-type-data"
                              name="concern-type-data"
                              placeholder={'e.g.\nRoad Obstructions\nIllegal Parking\nStray Animals'}
                              value={concernTypeData}
                              onChange={(e) => setConcernTypeData(e.target.value)}
                              rows={6}
                              className="resize-y text-sm"
                            />
                            {concernTypeData.trim() && (
                              <p className="text-xs text-muted-foreground">
                                {concernTypeData.split(/[,\n]/).map((t) => t.trim()).filter(Boolean).length} to add
                              </p>
                            )}
                          </div>

                          <Button
                            onClick={handleConcernTypeImport}
                            disabled={isImporting || !selectedDistrict || !selectedMunicipality || !concernTypeData.trim()}
                            className="w-full max-md:h-11 max-md:text-[15px]"
                          >
                            {isImporting ? <Loader2 className="animate-spin" /> : <Plus />}
                            {isImporting ? 'Adding…' : 'Add concern types'}
                          </Button>

                          {isAdmin && importedConcernTypes.length > 0 && (
                            <div className="border-t pt-3">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={handleClearConcernTypes}
                                className="w-full text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                              >
                                <AlertTriangle />
                                Clear all concern types…
                              </Button>
                            </div>
                          )}
                        </div>
                      </Card>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        </PageBody>


        {/* Weekly Reports Collection Modal */}
        <Dialog open={!!showCollectionView} onOpenChange={(open) => { if (!open) setShowCollectionView(false); }}>
          <DialogContent className="max-h-[90vh] gap-0 overflow-y-auto p-0 sm:max-w-6xl">
            <DialogHeader className="border-b p-4 pr-12 sm:p-6 max-sm:pt-7">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="flex size-11 shrink-0 max-sm:hidden items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
                  <Database className="size-5" />
                </div>
                <div className="text-left">
                  <DialogTitle className="text-lg">Weekly Reports Collection</DialogTitle>
                  <DialogDescription>View and manage all weekly reports stored in Firestore</DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="space-y-4 p-4 sm:p-6">
              {/* Filters */}
              <div className="grid grid-cols-1 gap-3 rounded-xl border bg-slate-50/60 p-4 md:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="collection-month">Month</Label>
                  <select
                    id="collection-month"
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className={NATIVE_SELECT}
                  >
                    <option value="">All Months</option>
                    <option value="January">January</option>
                    <option value="February">February</option>
                    <option value="March">March</option>
                    <option value="April">April</option>
                    <option value="May">May</option>
                    <option value="June">June</option>
                    <option value="July">July</option>
                    <option value="August">August</option>
                    <option value="September">September</option>
                    <option value="October">October</option>
                    <option value="November">November</option>
                    <option value="December">December</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="collection-year">Year</Label>
                  <select
                    id="collection-year"
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(e.target.value)}
                    className={NATIVE_SELECT}
                  >
                    <option value="">All Years</option>
                    <option value="2024">2024</option>
                    <option value="2025">2025</option>
                    <option value="2026">2026</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label>Actions</Label>
                  <div className="flex flex-col gap-2 sm:flex-row md:flex-col">
                    <Button
                      onClick={() => {
                        // Reload current weekly report data
                        loadWeeklyReportData();
                      }}
                      disabled={isLoadingWeeklyReports}
                      className="w-full"
                    >
                      {isLoadingWeeklyReports ? (
                        <Loader2 className="animate-spin" />
                      ) : (
                        <CheckCircle />
                      )}
                      Filter
                    </Button>

                    <Button
                      variant="destructive"
                      onClick={handleDeleteAllWeeklyReports}
                      className="w-full"
                      title="Delete ALL weekly reports from ALL locations in Firestore"
                    >
                      <AlertTriangle />
                      Delete All Reports
                    </Button>
                  </div>
                </div>
              </div>

              {/* Collection Data */}
              <div className="space-y-4">
                {isLoadingCollection ? (
                  <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
                    <Loader2 className="mr-2 size-5 animate-spin text-primary" />
                    Loading collection data...
                  </div>
                ) : weeklyReportsCollection.length === 0 ? (
                  <EmptyState
                    icon={Database}
                    title="No Reports Found"
                    description="No weekly reports found in the collection with the current filters."
                  />
                ) : (
                  <div className="space-y-3">
                    <p className="text-sm text-muted-foreground">
                      Showing {weeklyReportsCollection.length} report(s)
                    </p>

                    {weeklyReportsCollection.map((report) => (
                      <div key={report.id} className="rounded-xl border bg-white p-4 transition-shadow hover:shadow-card">
                        <div className="flex items-start justify-between">
                          <div className="min-w-0 flex-1">
                            <div className="mb-3 flex flex-wrap items-center gap-2">
                              <h3 className="text-base font-semibold text-slate-900">
                                {report.selectedMonth} {report.selectedYear}
                              </h3>
                              <ToneBadge tone="blue">
                                {report.activeMunicipalityTab || 'All Municipalities'}
                              </ToneBadge>
                            </div>

                            <div className="mb-3 grid grid-cols-1 gap-4 md:grid-cols-3">
                              <div>
                                <p className="text-xs text-muted-foreground">Created:</p>
                                <p className="text-sm font-medium text-slate-900">
                                  {new Date(report.createdAt).toLocaleDateString()} {new Date(report.createdAt).toLocaleTimeString()}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground">Last Updated:</p>
                                <p className="text-sm font-medium text-slate-900">
                                  {new Date(report.lastUpdated).toLocaleDateString()} {new Date(report.lastUpdated).toLocaleTimeString()}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground">Created By:</p>
                                <p className="text-sm font-medium text-slate-900">{report.createdBy}</p>
                              </div>
                            </div>

                            <div className="mb-3">
                              <p className="text-xs text-muted-foreground">Report Data Summary:</p>
                              <div className="mt-1 text-sm text-slate-900">
                                {report.weeklyReportData && Object.keys(report.weeklyReportData).length > 0 ? (
                                  <div className="flex flex-wrap gap-1.5">
                                    {Object.entries(report.weeklyReportData).map(([date, entries]) => (
                                      <Badge key={date} variant="secondary" className="font-medium">
                                        {date}: {Array.isArray(entries) ? entries.length : 0} entries
                                      </Badge>
                                    ))}
                                  </div>
                                ) : (
                                  <span className="text-muted-foreground">No data entries</span>
                                )}
                              </div>
                            </div>

                            <div className="text-xs text-muted-foreground">
                              ID: {report.id}
                            </div>
                          </div>

                          <div className="ml-4 flex items-center gap-2">
                            {/* Delete button temporarily disabled - function needs to be implemented */}
                            {/* <button
                            onClick={() => handleDeleteWeeklyReport(report.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors duration-200"
                            title="Delete Report"
                          >
                            <X className="h-4 w-4" />
                          </button> */}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
        <NotificationContainer notifications={notifications} onRemove={removeNotification} />

        {/* Photo Upload Dialog */}
        <Dialog open={showPhotoUploadDialog} onOpenChange={(open) => { if (!isUploadingPhotos) setShowPhotoUploadDialog(open); }}>
          <DialogContent className="flex max-h-[92vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl lg:max-w-4xl">
            {(() => {
              const isEditingExistingPhotos = entryHasExistingPhotos(currentPhotoEntry?.entry);
              const isAdminPhotoEdit = isAdmin;
              const canSavePhotos = isEditingExistingPhotos || photoRows.some(
                (row) => row.beforePhotos.length > 0 || row.afterPhotos.length > 0 || row.beforePreviews.length > 0 || row.afterPreviews.length > 0
              );
              const totalBefore = photoRows.reduce((n, r) => n + r.beforePreviews.length, 0);
              const totalAfter = photoRows.reduce((n, r) => n + r.afterPreviews.length, 0);
              const entryBarangay = String(currentPhotoEntry?.entry?.barangay || '').split(',')[0].trim();
              const entryDate = currentPhotoEntry?.date;

              // Compress the picked/dropped images and add them to a set
              const addPhotos = async (rowId, kind, fileList) => {
                const files = Array.from(fileList || []).filter((f) => f.type?.startsWith('image/'));
                if (!files.length) return;
                const row = photoRows.find((r) => r.id === rowId);
                if (kind === 'after' && (!row || row.beforePreviews.length === 0)) {
                  showError('Please upload before photos first');
                  return;
                }
                try {
                  setIsCompressingPhotos(true);
                  const compressed = await Promise.all(files.map((f) => compressImage(f, 1)));
                  const previews = await Promise.all(compressed.map((f) => new Promise((resolve) => {
                    const reader = new FileReader();
                    reader.onload = (ev) => resolve(ev.target.result);
                    reader.readAsDataURL(f);
                  })));
                  const previewKey = kind === 'before' ? 'beforePreviews' : 'afterPreviews';
                  const photoKey = kind === 'before' ? 'beforePhotos' : 'afterPhotos';
                  setPhotoRows((prev) => prev.map((r) => (r.id === rowId
                    ? { ...r, [previewKey]: [...r[previewKey], ...previews], [photoKey]: [...r[photoKey], ...compressed] }
                    : r)));
                } catch (err) {
                  console.error(`Error compressing ${kind} photos:`, err);
                  showError('Failed to compress image. Please try again.');
                } finally {
                  setIsCompressingPhotos(false);
                }
              };

              // Remove one photo (saved photos only by admins — enforced where the button is shown)
              const removePhoto = (rowId, kind, index) => {
                const previewKey = kind === 'before' ? 'beforePreviews' : 'afterPreviews';
                const photoKey = kind === 'before' ? 'beforePhotos' : 'afterPhotos';
                setPhotoRows((prev) => prev.map((r) => {
                  if (r.id !== rowId) return r;
                  const previewToRemove = r[previewKey][index];
                  if (isUrlPreview(previewToRemove)) {
                    return { ...r, [previewKey]: r[previewKey].filter((_, idx) => idx !== index) };
                  }
                  const savedBefore = r[previewKey].slice(0, index).filter(isUrlPreview).length;
                  const newFileIndex = index - savedBefore;
                  return {
                    ...r,
                    [previewKey]: r[previewKey].filter((_, idx) => idx !== index),
                    [photoKey]: r[photoKey].filter((_, idx) => idx !== newFileIndex),
                  };
                }));
              };

              const PANEL = {
                before: {
                  label: 'Before',
                  hint: 'Condition before the action',
                  letter: 'B',
                  badge: 'bg-blue-600',
                  text: 'text-blue-700',
                  border: 'border-blue-200',
                  tile: 'border-blue-200 text-blue-600 hover:border-blue-400 hover:bg-blue-50',
                  drop: 'border-blue-400 bg-blue-50',
                },
                after: {
                  label: 'After',
                  hint: 'Result after the action',
                  letter: 'A',
                  badge: 'bg-emerald-600',
                  text: 'text-emerald-700',
                  border: 'border-emerald-200',
                  tile: 'border-emerald-200 text-emerald-600 hover:border-emerald-400 hover:bg-emerald-50',
                  drop: 'border-emerald-400 bg-emerald-50',
                },
              };

              const renderPanel = (row, kind) => {
                const p = PANEL[kind];
                const previews = kind === 'before' ? row.beforePreviews : row.afterPreviews;
                const locked = kind === 'after' && row.beforePreviews.length === 0;
                const inputId = `${kind}-photo-input-${row.id}`;
                const dropProps = locked ? {} : {
                  onDragOver: (e) => { e.preventDefault(); e.currentTarget.dataset.drag = 'on'; },
                  onDragLeave: (e) => { delete e.currentTarget.dataset.drag; },
                  onDrop: (e) => {
                    e.preventDefault();
                    delete e.currentTarget.dataset.drag;
                    addPhotos(row.id, kind, e.dataTransfer?.files);
                  },
                };
                return (
                  <div className="flex min-w-0 flex-col rounded-lg border bg-white">
                    <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className={cn('flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white', p.badge)}>{p.letter}</span>
                        <span className={cn('text-sm font-semibold', p.text)}>{p.label}</span>
                        <span className="hidden truncate text-xs text-muted-foreground sm:inline">· {p.hint}</span>
                      </div>
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                        {previews.length} photo{previews.length === 1 ? '' : 's'}
                      </span>
                    </div>

                    <div className="p-3">
                      {previews.length === 0 ? (
                        /* Empty: one wide drop zone */
                        <label
                          htmlFor={locked ? undefined : inputId}
                          {...dropProps}
                          onClick={(e) => { if (locked) { e.preventDefault(); showError('Please upload before photos first'); } }}
                          className={cn(
                            'flex h-36 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed text-center transition-colors data-[drag=on]:border-solid',
                            locked
                              ? 'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400'
                              : cn('cursor-pointer bg-white', p.tile, kind === 'before' ? 'data-[drag=on]:border-blue-400 data-[drag=on]:bg-blue-50' : 'data-[drag=on]:border-emerald-400 data-[drag=on]:bg-emerald-50')
                          )}
                        >
                          <ImagePlus className="size-6" />
                          <span className="text-sm font-medium">
                            {locked ? 'Add before photos first' : `Add ${p.label.toLowerCase()} photos`}
                          </span>
                          {!locked && <span className="text-xs text-muted-foreground">Click or drag images here · you can pick several</span>}
                        </label>
                      ) : (
                        /* Thumbnails + a small "Add" tile of the same size */
                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4" {...dropProps}>
                          {previews.map((preview, index) => {
                            const canRemove = isAdminPhotoEdit || !isUrlPreview(preview);
                            return (
                              <div key={index} className={cn('group relative aspect-square overflow-hidden rounded-md border bg-slate-100', p.border)}>
                                <img src={preview} alt={`${p.label} ${index + 1}`} className="size-full object-cover" />
                                <span className={cn('absolute left-1 top-1 rounded px-1.5 py-px text-[10px] font-semibold text-white', p.badge)}>{index + 1}</span>
                                {!isUrlPreview(preview) && (
                                  <span className="absolute bottom-1 left-1 rounded bg-slate-900/70 px-1.5 py-px text-[10px] font-medium text-white">New</span>
                                )}
                                {canRemove && (
                                  <button
                                    type="button"
                                    onClick={() => removePhoto(row.id, kind, index)}
                                    className="absolute right-1 top-1 flex size-7 items-center sm:size-6 justify-center rounded-full bg-white/90 text-rose-600 shadow-sm ring-1 ring-slate-200 transition hover:bg-rose-600 hover:text-white sm:opacity-0 sm:group-hover:opacity-100"
                                    aria-label={`Remove ${p.label.toLowerCase()} photo ${index + 1}`}
                                    title="Remove photo"
                                  >
                                    <X className="size-3.5" />
                                  </button>
                                )}
                              </div>
                            );
                          })}
                          <label
                            htmlFor={inputId}
                            className={cn('flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed bg-white text-center transition-colors', p.tile)}
                            title={`Add more ${p.label.toLowerCase()} photos`}
                          >
                            <Plus className="size-5" />
                            <span className="text-[11px] font-medium">Add</span>
                          </label>
                        </div>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        id={inputId}
                        className="hidden"
                        onChange={(e) => {
                          addPhotos(row.id, kind, e.target.files);
                          e.target.value = '';
                        }}
                      />
                    </div>
                  </div>
                );
              };

              return (
                <>
                  {/* Header */}
                  <DialogHeader className="border-b p-5 pr-14 text-left max-sm:px-4 max-sm:pb-4 max-sm:pt-7">
                    <div className="flex items-start gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl max-sm:hidden bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
                        <Image className="size-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <DialogTitle className="text-lg">
                          {isEditingExistingPhotos ? 'Edit before & after photos' : 'Upload before & after photos'}
                        </DialogTitle>
                        <DialogDescription>
                          {isEditingExistingPhotos
                            ? isAdminPhotoEdit
                              ? 'Remove, replace or add photos, then save your changes.'
                              : 'Add or update photos. Only administrators can remove saved photos.'
                            : 'Show the condition before and after the action, one set per spot or concern.'}
                        </DialogDescription>
                        {(entryBarangay || entryDate) && (
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            {entryBarangay && (
                              <span className="inline-flex items-center gap-1 rounded-md border bg-slate-50 px-2 py-0.5 text-xs text-slate-700">
                                <MapPin className="size-3 text-slate-400" />
                                {entryBarangay}
                              </span>
                            )}
                            {entryDate && (
                              <span className="inline-flex items-center gap-1 rounded-md border bg-slate-50 px-2 py-0.5 text-xs text-slate-700">
                                <CalendarDays className="size-3 text-slate-400" />
                                {entryDate}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      <Button
                        variant="outline"
                        size="icon-sm"
                        onClick={() => setShowInstructionsModal(true)}
                        className="shrink-0"
                        title="How to upload photos"
                        aria-label="How to upload photos"
                      >
                        <HelpCircle />
                      </Button>
                    </div>
                  </DialogHeader>

                  {/* Body: the only scrolling area */}
                  <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/70 p-4 sm:p-5">
                    {isCompressingPhotos && (
                      <div className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700">
                        <Loader2 className="size-3.5 animate-spin" />
                        Preparing photos…
                      </div>
                    )}

                    {photoRows.map((row, rowIndex) => (
                      <section key={row.id} className="rounded-xl border bg-white p-3 shadow-sm sm:p-4">
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="flex size-6 items-center justify-center rounded-md bg-slate-900 text-xs font-bold text-white tabular-nums">{rowIndex + 1}</span>
                            <h3 className="text-sm font-semibold text-slate-900">Photo set {rowIndex + 1}</h3>
                            <span className="text-xs text-muted-foreground">
                              {row.beforePreviews.length} before · {row.afterPreviews.length} after
                            </span>
                          </div>
                          {photoRows.length > 1 && isAdminPhotoEdit && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setPhotoRows((prev) => prev.filter((r) => r.id !== row.id))}
                              className="h-9 shrink-0 text-rose-600 hover:bg-rose-50 hover:text-rose-700 sm:h-7"
                              title="Remove this photo set"
                            >
                              <X />
                              <span className="hidden sm:inline">Remove set</span>
                            </Button>
                          )}
                        </div>
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                          {renderPanel(row, 'before')}
                          {renderPanel(row, 'after')}
                        </div>
                      </section>
                    ))}

                    <button
                      type="button"
                      onClick={() => {
                        const newId = Math.max(...photoRows.map(r => r.id), 0) + 1;
                        setPhotoRows([...photoRows, { id: newId, beforePhotos: [], afterPhotos: [], beforePreviews: [], afterPreviews: [] }]);
                      }}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-white py-3 text-sm font-medium text-slate-600 transition-colors hover:border-slate-400 hover:bg-slate-50 hover:text-slate-900"
                    >
                      <Plus className="size-4" />
                      Add another photo set
                    </button>

                    {/* Action taken — needed once there are before and after photos */}
                    {(photoRows.some(row => row.beforePreviews.length > 0) && photoRows.some(row => row.afterPreviews.length > 0)) && (
                      <section className="space-y-2 rounded-xl border bg-white p-4 shadow-sm">
                        <Label htmlFor="photo-action-taken" className="text-sm font-semibold text-slate-900">
                          <MessageSquare className="size-4 text-slate-500" />
                          Action taken <span className="text-rose-500">*</span>
                        </Label>
                        <Textarea
                          id="photo-action-taken"
                          value={currentPhotoEntry?.entry?.remarks || ''}
                          onChange={(e) => {
                            if (currentPhotoEntry) {
                              const newValue = e.target.value;

                              // Update currentPhotoEntry immediately for responsive UI
                              setCurrentPhotoEntry(prev => ({
                                ...prev,
                                entry: { ...prev.entry, remarks: newValue }
                              }));

                              // Debounce the weeklyReportData update to prevent slowness
                              if (remarksDebounceRef.current) {
                                clearTimeout(remarksDebounceRef.current);
                              }

                              remarksDebounceRef.current = setTimeout(() => {
                                updateDateData(currentPhotoEntry.date, currentPhotoEntry.entryIndex, 'remarks', newValue);
                              }, 300); // Wait 300ms after user stops typing
                            }
                          }}
                          placeholder="What was done about this concern?"
                          rows={3}
                          className="resize-y text-sm"
                          required
                        />
                        <p className="text-xs text-muted-foreground">Required once after photos are added.</p>
                      </section>
                    )}
                  </div>

                  {/* Footer */}
                  <DialogFooter className="flex-row items-center gap-2 border-t bg-white p-4 sm:justify-between">
                    <span className="mr-auto hidden text-xs text-muted-foreground sm:inline">
                      {photoRows.length} set{photoRows.length === 1 ? '' : 's'} · {totalBefore} before · {totalAfter} after
                    </span>
                    <div className="ml-auto flex gap-2 max-sm:w-full max-sm:[&>button]:h-11 max-sm:[&>button]:flex-1 max-sm:[&>button:last-child]:flex-[2]">
                      <Button
                        variant="outline"
                        onClick={() => setShowPhotoUploadDialog(false)}
                        disabled={isUploadingPhotos}
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={handleUploadPhotos}
                        disabled={isUploadingPhotos || isCompressingPhotos || !canSavePhotos}
                      >
                        {isCompressingPhotos ? (
                          <>
                            <Loader2 className="animate-spin" />
                            Preparing…
                          </>
                        ) : isUploadingPhotos ? (
                          <>
                            <Loader2 className="animate-spin" />
                            {isEditingExistingPhotos ? 'Saving…' : 'Uploading…'}
                          </>
                        ) : (
                          <>
                            {isEditingExistingPhotos ? <Save /> : <Upload />}
                            {isEditingExistingPhotos ? 'Save changes' : 'Upload photos'}
                          </>
                        )}
                      </Button>
                    </div>
                  </DialogFooter>
                </>
              );
            })()}
          </DialogContent>
        </Dialog>

        {/* Photo View Dialog */}
        <Dialog open={showPhotoViewDialog} onOpenChange={setShowPhotoViewDialog}>
          <DialogContent className="flex max-h-[92vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl lg:max-w-4xl">
            {(() => {
              const vp = viewingPhotos || {};
              const asList = (v) => (Array.isArray(v) ? v : v ? [v] : []);
              // Same data for new (rows) and old (single before/after) entries
              const sets = Array.isArray(vp.rows) && vp.rows.length > 0
                ? vp.rows.map((row) => ({
                    before: asList(row.before),
                    after: asList(row.after),
                    beforeAt: row.beforeUploadedAt || [],
                    afterAt: row.afterUploadedAt || [],
                  }))
                : [{
                    before: asList(vp.before),
                    after: asList(vp.after),
                    beforeAt: vp.beforeUploadedAt || [],
                    afterAt: vp.afterUploadedAt || [],
                  }];
              const shownSets = sets.filter((s) => s.before.length || s.after.length);
              const totalBefore = sets.reduce((n, s) => n + s.before.length, 0);
              const totalAfter = sets.reduce((n, s) => n + s.after.length, 0);
              const [barangayName, municipalityName] = String(vp.barangay || '').split(',').map((p) => p.trim());
              const actionTaken = vp.remarks && totalAfter > 0 ? vp.remarks : '';

              return (
                <>
                  {/* Header */}
                  <DialogHeader className="border-b p-5 pr-14 text-left max-sm:px-4 max-sm:pb-4 max-sm:pt-7">
                    <div className="flex items-start gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl max-sm:hidden bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
                        <Image className="size-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <DialogTitle className="text-lg">Before & after photos</DialogTitle>
                        <DialogDescription>
                          {totalBefore} before · {totalAfter} after
                          {shownSets.length > 1 ? ` · ${shownSets.length} sets` : ''}
                          {' '}· click a photo to see it full screen
                        </DialogDescription>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {barangayName && (
                            <span className="inline-flex items-center gap-1 rounded-md border bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700">
                              <MapPin className="size-3 text-slate-400" />
                              {barangayName}
                              {municipalityName && <span className="font-normal text-muted-foreground">· {municipalityName}, Bataan</span>}
                            </span>
                          )}
                          {vp.date && (
                            <span className="inline-flex items-center gap-1 rounded-md border bg-slate-50 px-2 py-0.5 text-xs text-slate-700">
                              <CalendarDays className="size-3 text-slate-400" />
                              {vp.date}
                            </span>
                          )}
                          {vp.concernType && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                              <AlertTriangle className="size-3" />
                              {vp.concernType}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </DialogHeader>

                  {/* Body: the only scrolling area */}
                  <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/70 p-4 sm:p-5">
                    {shownSets.length === 0 ? (
                      <EmptyState icon={Image} title="No photos yet" description="This entry has no before or after photos." />
                    ) : (
                      shownSets.map((set, i) => (
                        <section key={i} className="rounded-xl border bg-white p-3 shadow-sm sm:p-4">
                          {shownSets.length > 1 && (
                            <div className="mb-3 flex items-center gap-2">
                              <span className="flex size-6 items-center justify-center rounded-md bg-slate-900 text-xs font-bold tabular-nums text-white">{i + 1}</span>
                              <h3 className="text-sm font-semibold text-slate-900">Photo set {i + 1}</h3>
                            </div>
                          )}
                          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                            <PhotoCarousel photos={set.before} timestamps={set.beforeAt} tone="before" label="Before" emptyText="No before photos" />
                            <PhotoCarousel photos={set.after} timestamps={set.afterAt} tone="after" label="After" emptyText="No after photos yet" />
                          </div>
                        </section>
                      ))
                    )}

                    {actionTaken && (
                      <section className="rounded-xl border border-emerald-200 bg-white p-4 shadow-sm">
                        <div className="mb-2 flex items-center gap-2">
                          <span className="flex size-6 items-center justify-center rounded-md bg-emerald-100 text-emerald-700">
                            <CheckCircle className="size-3.5" />
                          </span>
                          <h3 className="text-sm font-semibold text-slate-900">Action taken</h3>
                        </div>
                        <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{actionTaken}</p>
                      </section>
                    )}
                  </div>

                  {/* Footer */}
                  <DialogFooter className="border-t bg-white p-4 max-sm:[&>button]:h-11">
                    <Button variant="outline" onClick={() => setShowPhotoViewDialog(false)}>
                      Close
                    </Button>
                  </DialogFooter>
                </>
              );
            })()}
          </DialogContent>
        </Dialog>

        {/* Action Taken Entries Modal */}
        <Dialog open={showActionTakenModal} onOpenChange={setShowActionTakenModal}>
          <DialogContent className="max-h-[90vh] gap-0 overflow-y-auto p-0 sm:max-w-[900px]">
            <DialogHeader className="border-b p-4 pr-12 sm:p-6 max-sm:pt-7">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="flex size-11 shrink-0 max-sm:hidden items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-100">
                  <CheckCircle className="size-5" />
                </div>
                <div className="text-left">
                  <DialogTitle className="text-lg">Mga May Action Taken (with After Photos)</DialogTitle>
                  <DialogDescription>
                    List of all entries na may action taken at may after photos
                    {activeMunicipalityTab && (
                      <span className="mt-1 block font-medium text-primary">
                        {activeMunicipalityTab} — Overall Average: {getCriteriaOverallPercentage()}%
                      </span>
                    )}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="space-y-3 p-4 sm:p-6">
              {getActionTakenCount().entries.length === 0 ? (
                <EmptyState icon={CheckCircle} title="Walang entries na may action taken at after photos" />
              ) : (
                getActionTakenCount().entries.map(({ date, entry, entryIndex, afterPhotosCount }) => (
                  <div key={`${date}-${entryIndex}`} className="rounded-xl border bg-white p-3 transition-shadow hover:shadow-card sm:p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                      <div className="min-w-0 flex-1 space-y-3">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Clock className="size-3.5" />
                          <span className="font-medium">{date}</span>
                        </div>

                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                          <div>
                            <p className="text-xs font-medium text-muted-foreground">Barangay</p>
                            <p className="break-words text-sm font-semibold text-slate-900">{entry.barangay || 'N/A'}</p>
                          </div>
                          <div>
                            <p className="text-xs font-medium text-muted-foreground">Concern Type</p>
                            <p className="text-sm font-semibold text-amber-700">{entry.concernType || 'N/A'}</p>
                          </div>
                        </div>

                        <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
                          <p className="mb-1 text-xs font-semibold text-emerald-700">Action Taken</p>
                          <p className="break-words text-sm text-slate-800">{entry.actionTaken}</p>
                        </div>

                        {entry.remarks && (
                          <div className="rounded-lg border bg-slate-50 p-3">
                            <p className="mb-1 text-xs font-semibold text-slate-600">Remarks</p>
                            <p className="break-words text-sm text-slate-800">{entry.remarks}</p>
                          </div>
                        )}

                        {entry.photos && (
                          <div className="pt-1">
                            <div className="flex items-center gap-2">
                              <p className="text-xs font-medium text-muted-foreground">After Photos:</p>
                              <ToneBadge tone="emerald">{afterPhotosCount}</ToneBadge>
                            </div>
                            <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs">
                              {/* New format: rows structure */}
                              {entry.photos.rows && Array.isArray(entry.photos.rows) && entry.photos.rows.map((row, rowIndex) => (
                                <div key={rowIndex} className="flex flex-wrap gap-1.5">
                                  {row.before && Array.isArray(row.before) && row.before.length > 0 && (
                                    <ToneBadge tone="blue">
                                      Row {rowIndex + 1}: {row.before.length} before
                                    </ToneBadge>
                                  )}
                                  {row.after && Array.isArray(row.after) && row.after.length > 0 && (
                                    <ToneBadge tone="emerald">
                                      {row.after.length} after
                                    </ToneBadge>
                                  )}
                                </div>
                              ))}
                              {/* Old format: direct before/after */}
                              {!entry.photos.rows && (
                                <>
                                  {entry.photos.before && (
                                    <ToneBadge tone="blue">
                                      1 before
                                    </ToneBadge>
                                  )}
                                  {entry.photos.after && (
                                    <ToneBadge tone="emerald">
                                      {Array.isArray(entry.photos.after) ? entry.photos.after.length : 1} after
                                    </ToneBadge>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-row gap-2 sm:flex-col">
                        <Button
                          size="sm"
                          className="max-sm:h-9 max-sm:flex-1"
                          onClick={() => {
                            // Handle both photo formats
                            const photoData = entry.photos || {};

                            // Check if it's the new rows format
                            const hasRows = photoData.rows && Array.isArray(photoData.rows) && photoData.rows.length > 0;

                            setViewingPhotos({
                              date: date,
                              barangay: entry.barangay,
                              concernType: entry.concernType,
                              actionTaken: entry.actionTaken,
                              remarks: entry.remarks,
                              rows: hasRows ? photoData.rows : null,
                              before: !hasRows && photoData.before ? (Array.isArray(photoData.before) ? photoData.before : [photoData.before]) : [],
                              after: !hasRows && photoData.after ? (Array.isArray(photoData.after) ? photoData.after : [photoData.after]) : []
                            });
                            setShowPhotoViewDialog(true);
                            setShowActionTakenModal(false);
                          }}
                        >
                          <Eye />
                          View Photos
                        </Button>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            // Copy to clipboard
                            const text = `Date: ${date}\nBarangay: ${entry.barangay}\nConcern: ${entry.concernType}\nAction Taken: ${entry.actionTaken}${entry.remarks ? `\nRemarks: ${entry.remarks}` : ''}`;
                            navigator.clipboard.writeText(text);
                            toast.success('Copied to clipboard!');
                          }}
                          title="Copy details"
                          aria-label="Copy details"
                          className="max-sm:size-9 max-sm:px-0"
                        >
                          <Copy />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <DialogFooter className="items-center border-t bg-slate-50 p-4 sm:justify-between max-sm:flex-col max-sm:items-stretch max-sm:text-center max-sm:[&>button]:h-11">
              <div className="text-sm text-muted-foreground">
                <span className="font-semibold text-slate-900">{getActionTakenCount().entryCount}</span> entries •
                <span className="ml-1 font-semibold text-emerald-700">{getActionTakenCount().count}</span> after photos
              </div>
              <Button variant="outline" onClick={() => setShowActionTakenModal(false)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Instructions Modal */}
        <Dialog open={showInstructionsModal} onOpenChange={setShowInstructionsModal}>
          <DialogContent className="sm:max-w-[440px]">
            <DialogHeader>
              <DialogTitle className="text-lg">Quick instructions</DialogTitle>
              <DialogDescription>
                Step-by-step guide for uploading before and after photos
              </DialogDescription>
            </DialogHeader>

            <div className="max-h-[500px] space-y-3 overflow-y-auto">
              {[
                { n: 1, title: 'Before Photo', text: 'Capture the situation/area BEFORE taking action' },
                { n: 2, title: 'After Photo', text: 'Capture the same area AFTER action completed' },
                { n: 3, title: 'Multiple Rows', text: 'Click "Add Row" to upload photos for different areas/concerns' },
                { n: 4, title: 'Action Taken', text: 'Describe what action was taken (required when after photos exist)' },
              ].map((step) => (
                <div key={step.n} className="flex gap-3 rounded-xl border p-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-sm font-bold text-slate-700">{step.n}</div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-semibold text-slate-900">{step.title}</h4>
                    <p className="text-sm text-muted-foreground">{step.text}</p>
                  </div>
                </div>
              ))}

              <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
                <Lightbulb className="mt-0.5 size-4 shrink-0 text-blue-600" />
                <p>
                  <strong className="font-semibold">Tips:</strong> Photos auto-compress to under 2MB • Upload both before & after for complete documentation
                </p>
              </div>
            </div>

            <DialogFooter className="max-sm:[&>button]:h-11">
              <Button onClick={() => setShowInstructionsModal(false)}>
                Got it!
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}
