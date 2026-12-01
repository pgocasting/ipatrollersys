import React, { useState, useEffect, useRef } from "react";
import Layout from "../components/Layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardAction } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import { Label } from "../components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Progress } from "../components/ui/progress";
import { PageHeader, PageBody, StatCard, Dot, ToneBadge, Toolbar, SectionTitle, EmptyState } from "../components/app";
import { tone } from "../components/app/tones";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useNotification, NotificationContainer } from '../components/ui/notification';
import '../styles/ipatroller-mobile.css';
import {
  collection,
  query,
  getDocs,
  getDoc,
  doc,
  setDoc,
  updateDoc,
  orderBy,
  limit,
  where,
  onSnapshot,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from "xlsx";
import { toPng, toJpeg } from 'html-to-image';
import { ipatrollerLog, createSectionGroup, CONSOLE_GROUPS } from '../utils/consoleGrouping';
import { fetchMunicipalWeeklyReport, calculateWeeklyActionCounts } from '../utils/weeklyReportLoader';
import {
  Plus,
  Save,
  Download,
  Upload,
  CheckCircle,
  XCircle,
  BarChart3,
  Building2,
  MapPin,
  Calendar,
  Filter,
  Search,
  FileText,
  Printer,
  Edit,
  Trash2,
  MoreHorizontal,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Activity,
  TrendingUp,
  FileSpreadsheet,
  Trash,
  FileBarChart,
  Shield,
  Users,
  Target,
  Trophy,
  AlertTriangle,
  Zap,
  Sun,
  Moon,
  Camera,
  MoreVertical,
  Database,
  Wifi,
  WifiOff,
  Menu,
  Eye,
  Loader2,
  Info,
  Image as ImageIcon,
  Car,
  CheckCircle2
} from "lucide-react";


const MONTH_OPTIONS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
].map((m, idx) => ({ value: idx, label: m }));

const TOP_PERFORMERS_YEAR_OPTIONS = [2024, 2025, 2026, 2027, 2028, 2029, 2030].map((yr) => ({ value: yr, label: String(yr) }));

const buildYearOptions = (start, end) =>
  Array.from({ length: end - start + 1 }, (_, i) => start + i).map((year) => ({ value: year, label: String(year) }));

// Shared header style for the multi-line Criteria table columns
const CRITERIA_HEAD = "h-auto whitespace-normal py-3 align-top text-center text-[11px] normal-case tracking-normal leading-tight text-slate-600";

// Map the daily status text to a semantic tone
const PATROL_STATUS_TONES = { Active: "emerald", Warning: "amber", Inactive: "rose", "No Entry": "slate" };

function PatrolStatusBadge({ status }) {
  return (
    <ToneBadge tone={PATROL_STATUS_TONES[status] || "slate"} className="px-1.5 py-0 text-[10px]">
      {status}
    </ToneBadge>
  );
}

// Small tinted icon tile used in dialog headers
function IconTile({ icon: Icon, tone: toneName = "blue" }) {
  return (
    <div className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset", tone(toneName).icon)}>
      <Icon className="size-5" />
    </div>
  );
}

// Numeric shadcn Select (values are numbers, never empty strings)
function SimpleSelect({ id, value, onChange, options, disabled, className, ariaLabel }) {
  return (
    <Select value={String(value)} onValueChange={(v) => onChange(parseInt(v))} disabled={disabled}>
      <SelectTrigger id={id} aria-label={ariaLabel} className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={String(o.value)}>{o.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
export default function IPatroller({ onLogout, onNavigate, currentPage }) {
  const [patrolData, setPatrolData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [firestoreStatus, setFirestoreStatus] = useState('connecting');
  const { notifications, showSuccess, showError, removeNotification } = useNotification();
  const DAILY_ACTIVE_COUNT = 14;
  const DAILY_WARNING_COUNT = 13;
  const DAILY_INACTIVE_MAX = 12;
  const YEAR_OPTIONS_START = 2023;
  const YEAR_OPTIONS_END = new Date().getFullYear() + 10;
  const [selectedDistrict, setSelectedDistrict] = useState("ALL");
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("daily");
  const [expandedDistricts, setExpandedDistricts] = useState({
    "1ST DISTRICT": true,
    "2ND DISTRICT": true,
    "3RD DISTRICT": true,
  });
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [showPdfPreview, setShowPdfPreview] = useState(false);
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // Command Center Action Taken data state
  const [commandCenterActionData, setCommandCenterActionData] = useState({});

  // Top Performers state variables
  const [showTopPerformersModal, setShowTopPerformersModal] = useState(false);
  const [showTopPerformersPreview, setShowTopPerformersPreview] = useState(false);
  const [selectedTopPerformersMonth, setSelectedTopPerformersMonth] = useState(new Date().getMonth());
  const [selectedTopPerformersYear, setSelectedTopPerformersYear] = useState(new Date().getFullYear());
  const [filteredTopPerformersData, setFilteredTopPerformersData] = useState([]);
  const [loadingTopPerformers, setLoadingTopPerformers] = useState(false);
  const [topPerformersActionData, setTopPerformersActionData] = useState({});
  const [showTopPerformersSignatures, setShowTopPerformersSignatures] = useState(false);
  const topPerformersPreviewRef = useRef(null);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [showImageFormatModal, setShowImageFormatModal] = useState(false);
  // Weight sliders for Top Performers ranking formula


  // Date Range PDF Modal state variables
  const [showDateRangeModal, setShowDateRangeModal] = useState(false);
  const [pdfFromMonth, setPdfFromMonth] = useState(new Date().getMonth());
  const [pdfFromYear, setPdfFromYear] = useState(new Date().getFullYear());
  const [pdfToMonth, setPdfToMonth] = useState(new Date().getMonth());
  const [pdfToYear, setPdfToYear] = useState(new Date().getFullYear());
  const [isGeneratingRangePdf, setIsGeneratingRangePdf] = useState(false);

  // Daily Counts Export Modal state variables
  const [showDailyCountsExportModal, setShowDailyCountsExportModal] = useState(false);
  const [dailyCountsExportMonth, setDailyCountsExportMonth] = useState(new Date().getMonth());
  const [dailyCountsExportYear, setDailyCountsExportYear] = useState(new Date().getFullYear());
  const [isExportingDailyCounts, setIsExportingDailyCounts] = useState(false);

  // Calculate daily summary data for a specific day
  const getDailySummaryData = (dayIndex) => {
    const summaryData = {};

    Object.keys(municipalitiesByDistrict).forEach(district => {
      summaryData[district] = municipalitiesByDistrict[district].map(municipality => {
        const municipalityData = patrolData.find(item => item.municipality === municipality);
        const dailyCount = municipalityData ? municipalityData.data[dayIndex] || 0 : 0;
        const isActive = dailyCount >= DAILY_ACTIVE_COUNT;

        return {
          municipality,
          dailyCount,
          isActive,
          percentage: dailyCount >= DAILY_ACTIVE_COUNT ? 100 : Math.round((dailyCount / DAILY_ACTIVE_COUNT) * 100)
        };
      });
    });

    return summaryData;
  };

  // Remove unused state
  const moreOptionsRef = useRef(null);

  // Handle click outside for more options dropdown
  useEffect(() => {
    function handleClickOutside(event) {
      if (moreOptionsRef.current && !moreOptionsRef.current.contains(event.target)) {
        setShowMoreOptions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Generate dates for selected month and year
  const generateDates = (month, year) => {
    const dates = [];
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const currentDate = new Date();
    const isCurrentMonth =
      month === currentDate.getMonth() && year === currentDate.getFullYear();
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const isCurrentDay = isCurrentMonth && day === currentDate.getDate();
      dates.push({
        date: date,
        dayName: date.toLocaleDateString("en-US", { weekday: "short" }),
        dayNumber: day,
        fullDate: date.toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
        }),
        isCurrentDay: isCurrentDay,
      });
    }
    return dates;
  };

  const selectedDates = generateDates(selectedMonth, selectedYear);

  // Municipalities by district with barangay counts
  const municipalitiesByDistrict = {
    "1ST DISTRICT": ["Abucay", "Orani", "Samal", "Hermosa"],
    "2ND DISTRICT": ["Balanga City", "Pilar", "Orion", "Limay"],
    "3RD DISTRICT": ["Bagac", "Dinalupihan", "Mariveles", "Morong"],
  };

  // Barangay counts per municipality
  const barangayCounts = {
    "Abucay": 9,
    "Orani": 29,
    "Samal": 14,
    "Hermosa": 23,
    "Balanga City": 25,
    "Pilar": 19,
    "Orion": 23,
    "Limay": 12,
    "Bagac": 14,
    "Dinalupihan": 46,
    "Mariveles": 18,
    "Morong": 5
  };

  // Number of days to complete a C/M (Complete Monitoring)
  const daysToCompleteCM = {
    "Hermosa": 3,
    "Orani": 4,
    "Samal": 2,
    "Abucay": 1,
    "Balanga City": 4,
    "Pilar": 3,
    "Orion": 3,
    "Limay": 2,
    "Dinalupihan": 7,
    "Morong": 1,
    "Bagac": 2,
    "Mariveles": 3
  };

  // Frequency of visit for every barangay within a week
  const weeklyVisitFrequency = {
    "Hermosa": 2,
    "Orani": 2,
    "Samal": 4,
    "Abucay": 5,
    "Balanga City": 2,
    "Pilar": 3,
    "Orion": 2,
    "Limay": 4,
    "Dinalupihan": 1,
    "Morong": 2,
    "Bagac": 4,
    "Mariveles": 3
  };

  // Cache for Firestore data to avoid redundant reads
  const firestoreCache = useRef({});
  const lastLoadedRef = useRef({ month: null, year: null });

  // Load patrol data from Firestore
  useEffect(() => {
    loadPatrolDataFromFirestore();
    loadCommandCenterActionData();
  }, [selectedMonth, selectedYear]);

  // Load Top Performers data when modal is shown
  useEffect(() => {
    if (showTopPerformersModal) {
      loadTopPerformersData(selectedTopPerformersMonth, selectedTopPerformersYear);
    }
  }, [selectedTopPerformersMonth, selectedTopPerformersYear, showTopPerformersModal]);

  const loadPatrolDataFromFirestore = async () => {
    setLoading(true);
    setFirestoreStatus('connecting');

    try {
      // Create month-year ID for the selected month
      const monthYearId = `${String(selectedMonth + 1).padStart(2, "0")}-${selectedYear}`;

      // Define months that should be locked "No Entry" for 2025 (0-based: 0=Jan, 1=Feb)
      const lockedNoEntryMonths = [0, 1]; // January, February 2025
      const isLockedNoEntry = lockedNoEntryMonths.includes(selectedMonth) && selectedYear === 2025;

      // If it's a locked "No Entry" month in 2025, create locked data
      if (isLockedNoEntry) {
        const lockedData = [];
        Object.entries(municipalitiesByDistrict).forEach(([district, municipalities]) => {
          municipalities.forEach((municipality) => {
            const dailyData = selectedDates.map(() => null); // Set all days to null for "No Entry"
            const itemData = {
              id: `${district}-${municipality}`,
              municipality,
              district,
              data: dailyData,
              totalPatrols: 0,
              activeDays: 0,
              inactiveDays: 0,
              activePercentage: 0,
              isLocked: true, // Mark as locked
            };
            lockedData.push(itemData);
          });
        });

        setPatrolData(lockedData);
        setFirestoreStatus('connected');
        setLoading(false);
        return;
      }

      // Check cache first to avoid redundant reads
      const cacheKey = monthYearId;
      if (firestoreCache.current[cacheKey] &&
        lastLoadedRef.current.month === selectedMonth &&
        lastLoadedRef.current.year === selectedYear) {
        ipatrollerLog('📦 Using cached data for:', monthYearId);
        setPatrolData(firestoreCache.current[cacheKey]);
        setFirestoreStatus('connected');
        setLoading(false);
        return;
      }

      // Try to get data from Firestore for other months
      const monthDocRef = doc(db, 'patrolData', monthYearId);
      const municipalitiesRef = collection(monthDocRef, 'municipalities');

      // Use getDocs instead of onSnapshot to reduce reads
      const snapshot = await getDocs(municipalitiesRef);
      const firestoreData = [];

      snapshot.forEach((doc) => {
        const data = doc.data();
        if (data) {
          firestoreData.push({
            id: doc.id,
            ...data
          });
        }
      });

      // Always create initial structure for all municipalities first
      const allMunicipalitiesData = [];
      Object.entries(municipalitiesByDistrict).forEach(([district, municipalities]) => {
        municipalities.forEach((municipality) => {
          // Check if this municipality has data in Firestore
          const existingData = firestoreData.find(item =>
            item.municipality === municipality && item.district === district
          );

          if (existingData) {
            // Check if the existing data has any actual values (not all nulls)
            // Include 0 as valid data since it represents an actual entry
            const hasActualData = existingData.data && existingData.data.some(val => val !== null && val !== undefined);

            if (hasActualData) {
              // Recalculate activeDays and inactiveDays to exclude 0 values
              const requiredBarangays = barangayCounts[municipality] || 0;
              const activeDays = existingData.data.filter((val) => val !== null && val !== undefined && val >= DAILY_ACTIVE_COUNT).length;
              const inactiveDays = existingData.data.filter((val) => val !== null && val !== undefined && val > 0 && val <= DAILY_INACTIVE_MAX).length;
              const totalPatrols = existingData.data.reduce((sum, val) => sum + (val || 0), 0);
              const activePercentage = existingData.data.length > 0 ? Math.round((activeDays / existingData.data.length) * 100) : 0;

              // Use Firestore data but with recalculated stats
              allMunicipalitiesData.push({
                ...existingData,
                activeDays,
                inactiveDays,
                totalPatrols,
                activePercentage
              });
            } else {
              // Even if data exists in Firestore, if it's all nulls, treat as "No Entry"
              const dailyData = selectedDates.map(() => null); // Set all days to null for "No Entry"
              const itemData = {
                id: `${district}-${municipality}`,
                municipality,
                district,
                data: dailyData,
                totalPatrols: 0,
                activeDays: 0,
                inactiveDays: 0,
                activePercentage: 0,
              };
              allMunicipalitiesData.push(itemData);
            }
          } else {
            // Create "No Entry" data for municipalities without Firestore data
            const dailyData = selectedDates.map(() => null); // Set all days to null for "No Entry"
            const itemData = {
              id: `${district}-${municipality}`,
              municipality,
              district,
              data: dailyData,
              totalPatrols: 0,
              activeDays: 0,
              inactiveDays: 0,
              activePercentage: 0,
            };
            allMunicipalitiesData.push(itemData);
          }
        });
      });

      // Cache the data
      firestoreCache.current[cacheKey] = allMunicipalitiesData;
      lastLoadedRef.current = { month: selectedMonth, year: selectedYear };

      setPatrolData(allMunicipalitiesData);
      setFirestoreStatus('connected');

    } catch (error) {
      ipatrollerLog('❌ Error loading from Firestore:', error, 'error');
      setFirestoreStatus('error');
      // Fallback to local data
      createLocalFallbackData();
    } finally {
      setLoading(false);
    }
  };

  // Cache for Command Center data
  const commandCenterCache = useRef({});

  // Load Command Center Action Taken data for weekly attended reports
  const loadCommandCenterActionData = async () => {
    const actionDataGroup = createSectionGroup(CONSOLE_GROUPS.ACTION_CENTER, false);

    try {
      const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
      ];
      const selectedMonthName = monthNames[selectedMonth];
      const monthYear = `${selectedMonthName}_${selectedYear}`;

      // Check cache first
      const cacheKey = `${selectedMonth}-${selectedYear}`;
      if (commandCenterCache.current[cacheKey]) {
        actionDataGroup.log('📦 Using cached Command Center data for:', monthYear);
        setCommandCenterActionData(commandCenterCache.current[cacheKey]);
        actionDataGroup.end();
        return;
      }

      actionDataGroup.log(`🔄 Loading Command Center Action Taken data for: ${selectedMonthName} ${selectedYear}`);

      // Load data for all municipalities
      const municipalities = [
        "Abucay", "Bagac", "Balanga City", "Dinalupihan", "Hermosa",
        "Limay", "Mariveles", "Morong", "Orani", "Orion", "Pilar", "Samal"
      ];

      // Determine counting logic based on year and month
      // April to December 2026 and future years (2027+): Count based on after photos
      // January to March (all years): Keep existing logic unchanged
      const isAprilToDecember2026OrLater = 
        (selectedYear === 2026 && selectedMonth >= 3) || 
        (selectedYear > 2026 && selectedMonth >= 3);
      const isMarchToOctober = selectedMonth >= 2 && selectedMonth <= 9;

      // OPTIMIZED: Load all municipalities in PARALLEL using unified weeklyReportLoader (supports split docs)
      const fetchPromises = municipalities.map(async (municipality) => {
        try {
          const report = await fetchMunicipalWeeklyReport(db, municipality, monthYear);
          const { counts } = calculateWeeklyActionCounts(report.weeklyReportData, selectedMonth, selectedYear);
          return { municipality, counts };
        } catch (error) {
          actionDataGroup.error(`❌ Error loading data for ${municipality}:`, error);
          return { municipality, counts: [0, 0, 0, 0] };
        }
      });

      // Wait for ALL municipalities to load simultaneously
      const results = await Promise.all(fetchPromises);

      // Build action data object from results
      const actionData = {};
      results.forEach(({ municipality, counts }) => {
        actionData[municipality] = counts;
      });

      // Cache the data
      commandCenterCache.current[cacheKey] = actionData;

      setCommandCenterActionData(actionData);
      actionDataGroup.log('✅ Action Center data loading completed successfully');
      actionDataGroup.end();

    } catch (error) {
      actionDataGroup.error('❌ Error loading Command Center Action Taken data:', error);
      actionDataGroup.end();
      setCommandCenterActionData({});
    }
  };

  const createInitialFirestoreStructure = async (monthYearId) => {
    try {
      const initialData = [];

      Object.entries(municipalitiesByDistrict).forEach(([district, municipalities]) => {
        municipalities.forEach((municipality) => {
          const dailyData = selectedDates.map(() => null); // Initialize with null for "No Entry"
          const totalPatrols = 0; // Keep as 0 for "No Entry" state

          // Calculate active/inactive days based on barangay count for this municipality
          const requiredBarangays = barangayCounts[municipality] || 0;
          const activeDays = 0; // No active days for "No Entry" state
          const inactiveDays = 0; // No inactive days for "No Entry" state
          const activePercentage = 0; // 0% for "No Entry" state

          const itemData = {
            id: `${district}-${municipality}`,
            municipality,
            district,
            data: dailyData,
            totalPatrols,
            activeDays,
            inactiveDays,
            activePercentage,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          };

          initialData.push(itemData);
        });
      });

      // Save to Firestore
      const batch = [];
      initialData.forEach((item) => {
        const docRef = doc(db, 'patrolData', monthYearId, 'municipalities', item.id);
        batch.push(setDoc(docRef, item));
      });

      // Execute batch write
      await Promise.all(batch);

      // Update local state
      setPatrolData(initialData);
      setFirestoreStatus('connected');

    } catch (error) {
      ipatrollerLog('❌ Error creating Firestore structure:', error, 'error');
      setFirestoreStatus('error');
      // Fallback to local data
      createLocalFallbackData();
    }
  };

  const createInitialNoEntryStructure = () => {
    // Create "No Entry" data for all municipalities when no Firestore data exists
    const noEntryData = [];
    Object.entries(municipalitiesByDistrict).forEach(([district, municipalities]) => {
      municipalities.forEach((municipality) => {
        const dailyData = selectedDates.map(() => null); // Set all days to null for "No Entry"
        const itemData = {
          id: `${district}-${municipality}`,
          municipality,
          district,
          data: dailyData,
          totalPatrols: 0,
          activeDays: 0,
          inactiveDays: 0,
          activePercentage: 0,
        };
        noEntryData.push(itemData);
      });
    });

    setPatrolData(noEntryData);
  };

  const createLocalFallbackData = () => {
    // Create fallback data with "No Entry" for all municipalities
    createInitialNoEntryStructure();
    setFirestoreStatus('offline');
  };

  const syncToFirestore = async () => {
    if (firestoreStatus !== 'connected') {
      return;
    }

    try {
      setLoading(true);
      const monthYearId = `${String(selectedMonth + 1).padStart(2, "0")}-${selectedYear}`;

      // Find municipalities that have actual data (not all nulls)
      // Include entries with 0 as they represent actual data entry
      const municipalitiesWithData = patrolData.filter(item =>
        item.data.some(value => value !== null && value !== undefined)
      );

      if (municipalitiesWithData.length === 0) {
        toast.info('No changes to save', {
          description: 'No patrol data has been entered yet',
          duration: 3000,
          position: 'top-right',
          style: { background: 'white' },
        });
        showSuccess('No changes to save - No patrol data has been entered yet');
        setLoading(false);
        return;
      }

      // Save only municipalities with data
      const batch = [];
      municipalitiesWithData.forEach((item) => {
        const docRef = doc(db, 'patrolData', monthYearId, 'municipalities', item.id);
        batch.push(setDoc(docRef, {
          ...item,
          updatedAt: serverTimestamp()
        }));
      });

      await Promise.all(batch);
      setFirestoreStatus('connected');

      // Show success toast with details about actually updated municipalities
      const municipalityNames = municipalitiesWithData.map(item => item.municipality).join(', ');
      toast.success('Changes saved successfully', {
        description: municipalitiesWithData.length === 1
          ? `Updated patrol data for ${municipalityNames}`
          : `Updated patrol data for ${municipalitiesWithData.length} municipalities: ${municipalityNames}`,
        duration: 3000,
        position: 'top-right',
        style: { background: 'white' },
      });
      showSuccess('Changes saved successfully!');

    } catch (error) {
      ipatrollerLog('❌ Error syncing to Firestore:', error, 'error');
      setFirestoreStatus('error');
      // Show error toast with more details
      toast.error('Failed to save changes', {
        description: `Error: ${error.message || 'Failed to sync with Firestore'}`,
        duration: 4000,
        position: 'top-right',
        style: { background: 'white' },
      });
      showError('Failed to save changes');
    } finally {
      setLoading(false);
    }
  };

  const handleAddPatrolData = (municipality, district, dayIndex, value) => {
    // Check if this is a locked "No Entry" month (January/February 2025)
    const lockedNoEntryMonths = [0, 1]; // January, February 2025
    const isLockedNoEntry = lockedNoEntryMonths.includes(selectedMonth) && selectedYear === 2025;

    // Prevent editing in locked "No Entry" months
    if (isLockedNoEntry) {
      return;
    }

    // Only update local state, don't save to Firestore
    const updatedData = patrolData.map((item) => {
      if (item.municipality === municipality && item.district === district) {
        const newData = [...item.data];
        newData[dayIndex] = value; // Keep null values as null, numbers as numbers
        const totalPatrols = newData.reduce((sum, val) => sum + (val || 0), 0);

        // Calculate active/inactive days based on barangay count for this municipality
        const requiredBarangays = barangayCounts[municipality] || 0;
        const activeDays = newData.filter((val) => val !== null && val !== undefined && val >= DAILY_ACTIVE_COUNT).length;
        const inactiveDays = newData.filter((val) => val !== null && val !== undefined && val > 0 && val <= DAILY_INACTIVE_MAX).length;
        const activePercentage = Math.round((activeDays / newData.length) * 100);

        return {
          ...item,
          data: newData,
          totalPatrols,
          activeDays,
          inactiveDays,
          activePercentage,
        };
      }
      return item;
    });

    setPatrolData(updatedData);
  };

  const toggleDistrictExpansion = (district) => {
    setExpandedDistricts((prev) => ({
      ...prev,
      [district]: !prev[district],
    }));
  };

  // Function to clear all 0 values after a specific day and set them to null (No Entry)
  const clearZeroValuesAfterDay = (afterDayIndex) => {
    const updatedData = patrolData.map((item) => {
      const newData = [...item.data];

      // Set all values after the specified day to null if they are 0
      for (let i = afterDayIndex + 1; i < newData.length; i++) {
        if (newData[i] === 0) {
          newData[i] = null;
        }
      }

      // Recalculate totals
      const totalPatrols = newData.reduce((sum, val) => sum + (val || 0), 0);
      const requiredBarangays = barangayCounts[item.municipality] || 0;
      const activeDays = newData.filter((val) => val !== null && val !== undefined && val >= DAILY_ACTIVE_COUNT).length;
      const inactiveDays = newData.filter((val) => val !== null && val !== undefined && val > 0 && val <= DAILY_INACTIVE_MAX).length;
      const activePercentage = Math.round((activeDays / newData.length) * 100);

      return {
        ...item,
        data: newData,
        totalPatrols,
        activeDays,
        inactiveDays,
        activePercentage,
      };
    });

    setPatrolData(updatedData);
    toast.success('Cleared unwanted 0 values', {
      description: 'All 0 values after the specified day have been set to "No Entry"',
      duration: 3000,
      position: 'top-right',
      style: { background: 'white' },
    });
    showSuccess('Cleared unwanted 0 values successfully');
  };

  const getStatusColor = (value, municipality) => {
    if (value === null || value === undefined)
      return "bg-gray-100 text-gray-800";
    if (value === 0)
      return "bg-red-600 text-white";

    if (value >= DAILY_ACTIVE_COUNT)
      return "bg-green-600 text-white";
    if (value === DAILY_WARNING_COUNT)
      return "bg-yellow-500 text-white";
    return "bg-red-600 text-white";
  };

  const getStatusText = (value, municipality) => {
    if (value === null || value === undefined) return "No Entry";
    if (value === 0) return "Inactive";

    if (value >= DAILY_ACTIVE_COUNT) return "Active";
    if (value === DAILY_WARNING_COUNT) return "Warning";
    return "Inactive";
  };

  // Generate PDF for Criteria tab
  const generateCriteriaPdf = () => {
    try {
      setIsGeneratingPdf(true);

      const doc = new jsPDF('l', 'mm', 'a4'); // Landscape orientation for wide table
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      // Month names
      const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
      ];

      // Header
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      const title = `I-Patroller Criteria Report - ${monthNames[selectedMonth]} ${selectedYear}`;
      doc.text(title, pageWidth / 2, 15, { align: 'center' });

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(`Generated on: ${new Date().toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })}`, pageWidth / 2, 22, { align: 'center' });

      // Prepare table data
      const DAILY_MIN = 14;
      const WEEKLY_MIN = DAILY_MIN * 7; // 98
      const tableData = [];

      // Group data by district
      const groupedData = patrolData.reduce((acc, item) => {
        if (!acc[item.district]) {
          acc[item.district] = [];
        }
        acc[item.district].push(item);
        return acc;
      }, {});

      let rowNumber = 1;

      // Process each district
      Object.keys(groupedData).sort().forEach((district) => {
        // Add district header row
        tableData.push([
          { content: district, colSpan: 21, styles: { fillColor: [200, 200, 200], fontStyle: 'bold', halign: 'left' } }
        ]);

        // Add municipality rows
        groupedData[district].forEach((item) => {
          const brgy = barangayCounts[item.municipality] || 0;
          const daysToComplete = daysToCompleteCM[item.municipality] || 1;
          const frequencyPerWeek = weeklyVisitFrequency[item.municipality] || 1;
          const totalDays = selectedDates.length;

          // Calculate weekly data
          const weeklyActual = [];
          const weeklyAttended = [];
          const municipalityActionCounts = commandCenterActionData[item.municipality] || [0, 0, 0, 0];

          for (let week = 0; week < 4; week++) {
            const weekStart = week * 7;
            const weekEnd = Math.min(weekStart + 7, totalDays);

            if (weekStart < totalDays) {
              const weekData = item.data.slice(weekStart, weekEnd);
              const weekSum = weekData.reduce((sum, v) => sum + (v || 0), 0);
              weeklyActual.push(weekSum);
              weeklyAttended.push(municipalityActionCounts[week] || 0);
            } else {
              weeklyActual.push(0);
              weeklyAttended.push(0);
            }
          }

          // Calculate efficiency for each week
          const weeklyEfficiency = weeklyAttended.map(attended =>
            Math.floor((attended / WEEKLY_MIN) * 100)
          );

          // Calculate overall percentage
          const totalAttended = weeklyAttended.reduce((sum, attended) => sum + attended, 0);
          const totalMinimum = WEEKLY_MIN * 4;
          const overallPercentage = Math.min(Math.floor((totalAttended / totalMinimum) * 100), 100);

          // Add row data
          tableData.push([
            rowNumber++,
            item.municipality,
            brgy,
            DAILY_MIN,
            7,
            daysToComplete,
            frequencyPerWeek,
            WEEKLY_MIN,
            weeklyActual[0],
            weeklyActual[1],
            weeklyActual[2],
            weeklyActual[3],
            weeklyAttended[0],
            weeklyAttended[1],
            weeklyAttended[2],
            weeklyAttended[3],
            `${weeklyEfficiency[0]}%`,
            `${weeklyEfficiency[1]}%`,
            `${weeklyEfficiency[2]}%`,
            `${weeklyEfficiency[3]}%`,
            `${overallPercentage}%`
          ]);
        });
      });

      // Generate table with adjusted settings to fit page
      autoTable(doc, {
        startY: 28,
        head: [[
          '#',
          'Municipality/City',
          'No. of\nBarangay',
          'Min No.\nRpts/Day',
          'Target\nBrgys/Day',
          'Days to\nComplete\nC/M',
          'Freq\nVisit\n/Week',
          'Min No.\nRpts/Week',
          'W1',
          'W2',
          'W3',
          'W4',
          'W1',
          'W2',
          'W3',
          'W4',
          'W1',
          'W2',
          'W3',
          'W4',
          'Overall\nAverage'
        ]],
        body: tableData,
        theme: 'grid',
        styles: {
          fontSize: 6,
          cellPadding: 1.5,
          halign: 'center',
          valign: 'middle',
          lineWidth: 0.1
        },
        headStyles: {
          fillColor: [66, 139, 202],
          textColor: 255,
          fontStyle: 'bold',
          fontSize: 5.5,
          halign: 'center',
          cellPadding: 1.5
        },
        columnStyles: {
          0: { cellWidth: 7 },   // #
          1: { cellWidth: 22, halign: 'left' },  // Municipality
          2: { cellWidth: 10 },  // Barangay
          3: { cellWidth: 10 },  // Min Reports/Day
          4: { cellWidth: 10 },  // Target Brgys
          5: { cellWidth: 10 },  // Days C/M
          6: { cellWidth: 9 },   // Frequency
          7: { cellWidth: 10 },  // Min Reports/Week
          8: { cellWidth: 9 },   // W1 Actual
          9: { cellWidth: 9 },   // W2 Actual
          10: { cellWidth: 9 },  // W3 Actual
          11: { cellWidth: 9 },  // W4 Actual
          12: { cellWidth: 9 },  // W1 Attended
          13: { cellWidth: 9 },  // W2 Attended
          14: { cellWidth: 9 },  // W3 Attended
          15: { cellWidth: 9 },  // W4 Attended
          16: { cellWidth: 9 },  // W1 Efficiency
          17: { cellWidth: 9 },  // W2 Efficiency
          18: { cellWidth: 9 },  // W3 Efficiency
          19: { cellWidth: 9 },  // W4 Efficiency
          20: { cellWidth: 11 }  // Overall
        },
        didParseCell: function(data) {
          // Style district header rows
          if (data.row.section === 'body' && data.cell.raw && typeof data.cell.raw === 'object' && data.cell.raw.colSpan) {
            data.cell.styles.fillColor = [220, 220, 220];
            data.cell.styles.fontStyle = 'bold';
          }
          // Highlight overall percentage column
          if (data.column.index === 20 && data.row.section === 'body') {
            const value = parseInt(data.cell.text[0]);
            if (!isNaN(value)) {
              if (value >= 90) {
                data.cell.styles.fillColor = [76, 175, 80]; // Green
                data.cell.styles.textColor = 255;
                data.cell.styles.fontStyle = 'bold';
              } else if (value >= 75) {
                data.cell.styles.fillColor = [139, 195, 74]; // Light green
                data.cell.styles.fontStyle = 'bold';
              } else if (value >= 60) {
                data.cell.styles.fillColor = [255, 235, 59]; // Yellow
                data.cell.styles.fontStyle = 'bold';
              } else if (value >= 50) {
                data.cell.styles.fillColor = [255, 193, 7]; // Orange
                data.cell.styles.fontStyle = 'bold';
              } else {
                data.cell.styles.fillColor = [244, 67, 54]; // Red
                data.cell.styles.textColor = 255;
                data.cell.styles.fontStyle = 'bold';
              }
            }
          }
        },
        margin: { top: 28, left: 5, right: 5, bottom: 70 },
        tableWidth: 'auto'
      });

      // Add computation formulas at the bottom
      const finalY = doc.lastAutoTable.finalY + 8;
      let currentY = finalY;
      
      // Check if we need a new page
      if (currentY > pageHeight - 75) {
        doc.addPage();
        currentY = 15;
      }
      
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.text('Computation Formulas:', 10, currentY);
      
      doc.setFontSize(6.5);
      doc.setFont('helvetica', 'normal');
      
      // Formula 1: Actual No. of Report/Week
      doc.setFont('helvetica', 'bold');
      doc.text('1. Actual No. of Report/Week:', 10, currentY + 5);
      doc.setFont('helvetica', 'normal');
      doc.text('   Sum of daily patrol counts for 7 days (Day 1 to Day 7 for Week 1, Day 8 to Day 14 for Week 2, etc.)', 10, currentY + 9);
      doc.text('   Formula: Week Total = Day1 + Day2 + Day3 + Day4 + Day5 + Day6 + Day7', 10, currentY + 13);
      
      // Formula 2: Minimum Number of Reports/Week
      doc.setFont('helvetica', 'bold');
      doc.text('2. Minimum Number of Reports/Week:', 10, currentY + 18);
      doc.setFont('helvetica', 'normal');
      doc.text('   Formula: Minimum Reports/Week = Minimum Reports/Day x 7 days', 10, currentY + 22);
      doc.text('   Example: 14 reports/day x 7 days = 98 reports/week', 10, currentY + 26);
      
      // Formula 3: % of Efficiency per Week
      doc.setFont('helvetica', 'bold');
      doc.text('3. % of Efficiency per Week:', 10, currentY + 31);
      doc.setFont('helvetica', 'normal');
      doc.text('   Formula: Efficiency % = (No. of Report Attended / Minimum Number of Reports per Week) x 100', 10, currentY + 35);
      doc.text('   Example: (85 attended / 98 minimum) x 100 = 86.73% (rounded down to 86%)', 10, currentY + 39);
      
      // Formula 4: Overall Average
      doc.setFont('helvetica', 'bold');
      doc.text('4. Overall Average:', 10, currentY + 44);
      doc.setFont('helvetica', 'normal');
      doc.text('   Formula: Overall % = (Total Reports Attended in All Weeks / Total Minimum Reports for All Weeks) x 100', 10, currentY + 48);
      doc.text('   Total Minimum = 98 reports/week x 4 weeks = 392 reports', 10, currentY + 52);
      doc.text('   Example: (350 total attended / 392 total minimum) x 100 = 89.28% (rounded down to 89%, capped at 100%)', 10, currentY + 56);

      // Save PDF
      const fileName = `IPatroller_Criteria_${monthNames[selectedMonth]}_${selectedYear}.pdf`;
      doc.save(fileName);

      toast.success('PDF Generated Successfully', {
        description: `${fileName} has been downloaded`,
        duration: 3000,
        position: 'top-right',
        style: { background: 'white' },
      });
      showSuccess('PDF generated successfully!');

    } catch (error) {
      console.error('Error generating PDF:', error);
      toast.error('Failed to generate PDF', {
        description: error.message || 'An error occurred while generating the PDF',
        duration: 4000,
        position: 'top-right',
        style: { background: 'white' },
      });
      showError('Failed to generate PDF');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Top Performers functions
  const loadTopPerformersData = async (month, year) => {
    try {
      setLoadingTopPerformers(true);

      const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
      ];
      const monthYearId = `${String(month + 1).padStart(2, "0")}-${year}`;
      const monthYear = `${monthNames[month]}_${year}`;

      const municipalities = [
        "Abucay", "Bagac", "Balanga City", "Dinalupihan", "Hermosa",
        "Limay", "Mariveles", "Morong", "Orani", "Orion", "Pilar", "Samal"
      ];
      // Same logic as main criteria: April to December 2026 and future years count based on after photos
      const isAprilToDecember2026OrLater = 
        (year === 2026 && month >= 3) || 
        (year > 2026 && month >= 3);
      const isMarchToOctober = month >= 2 && month <= 9;

      // Load patrol data AND Command Center action data IN PARALLEL for the correct month/year (supports split docs)
      const [querySnapshot, ccResults] = await Promise.all([
        getDocs(collection(db, 'patrolData', monthYearId, 'municipalities')),
        Promise.all(municipalities.map(async (municipality) => {
          try {
            const report = await fetchMunicipalWeeklyReport(db, municipality, monthYear);
            const { counts } = calculateWeeklyActionCounts(report.weeklyReportData, month, year);
            return { municipality, counts };
          } catch {
            return { municipality, counts: [0, 0, 0, 0] };
          }
        }))
      ]);

      // Build action data map for this specific month/year
      const actionData = {};
      ccResults.forEach(({ municipality, counts }) => {
        actionData[municipality] = counts;
      });
      setTopPerformersActionData(actionData);

      // Build patrol data
      const topPerformersData = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        if (data && data.municipality) {
          topPerformersData.push({
            id: doc.id,
            municipality: data.municipality,
            district: data.district,
            data: data.data || []
          });
        }
      });

      setFilteredTopPerformersData(topPerformersData);
    } catch (error) {
      ipatrollerLog('Error loading top performers data:', error, 'error');
      setFilteredTopPerformersData([]);
      setTopPerformersActionData({});
    } finally {
      setLoadingTopPerformers(false);
    }
  };

  const getTopPerformers = () => {
    const dataToUse = filteredTopPerformersData;

    if (!dataToUse || dataToUse.length === 0) {
      return [];
    }

    return dataToUse
      .filter(item => item && (item.municipality || item.id))
      .map(item => {
        // Calculate Active Days from Daily Counts tab logic (days with >= 14 patrols)
        const activeDays = item.data.filter(count => count >= DAILY_ACTIVE_COUNT).length;
        const inactiveDays = item.data.filter(count => count <= DAILY_INACTIVE_MAX && count > 0).length;
        const totalDays = item.data.length;

        // Calculate Total Patrols (sum of all daily patrols)
        const totalPatrols = item.data.reduce((sum, count) => sum + (count || 0), 0);

        // Get Action Taken counts from the Top Performers-specific Command Center data
        // (loaded for the correct Top Performers month/year, NOT the main page month)
        const municipalityActionCounts = topPerformersActionData[item.municipality] || [0, 0, 0, 0];
        const WEEKLY_MIN = 98; // 14 weekly patrols × 7 days

        // Determine which period we're in
        const isNovDec2025 = selectedTopPerformersYear === 2025 && (selectedTopPerformersMonth === 10 || selectedTopPerformersMonth === 11);
        const isMarchToOctober2025 = selectedTopPerformersYear === 2025 && selectedTopPerformersMonth >= 2 && selectedTopPerformersMonth <= 9;
        const isJan2026OrLater = selectedTopPerformersYear >= 2026;

        let rawPercentage; // Uncapped value — used for sorting

        if (isJan2026OrLater) {
          // Jan 2026 onwards: Use Overall Average from Criteria tab / Command Center formula:
          // Overall % = (Total Attended / Total Minimum) × 100, capped at 100%
          const totalAttended = municipalityActionCounts.slice(0, 4).reduce((sum, attended) => sum + (attended || 0), 0);
          const totalMinimum = WEEKLY_MIN * 4; // 98 × 4 = 392
          rawPercentage = Math.min(Math.floor((totalAttended / totalMinimum) * 100), 100);

          // Active Days score: (activeDays / totalDays) * 100, capped at 100
          const computedActiveDaysScore = totalDays > 0 ? Math.min(Math.round((activeDays / totalDays) * 100), 100) : 0;

        } else if (isNovDec2025) {
          // Nov–Dec 2025: average of 4 weekly efficiencies (each capped per week at 100)
          const weeklyEfficiency = [];
          for (let week = 0; week < 4; week++) {
            const attended = municipalityActionCounts[week] || 0;
            weeklyEfficiency.push(Math.min(Math.floor((attended / WEEKLY_MIN) * 100), 100));
          }
          rawPercentage = Math.round(weeklyEfficiency.reduce((sum, e) => sum + e, 0) / 4);

        } else if (isMarchToOctober2025) {
          // March–Oct 2025: based on total patrols vs expected max
          const expectedMaxPatrols = totalDays * DAILY_ACTIVE_COUNT;
          rawPercentage = expectedMaxPatrols > 0 ? Math.round((totalPatrols / expectedMaxPatrols) * 100) : 0;

        } else {
          // Legacy months: sum of 4 weekly efficiencies (each capped at 100 per week)
          const weeklyEfficiency = [];
          for (let week = 0; week < 4; week++) {
            const weekStart = week * 7;
            if (weekStart < totalDays) {
              const attended = municipalityActionCounts[week] || 0;
              weeklyEfficiency.push(Math.min(Math.floor((attended / WEEKLY_MIN) * 100), 100));
            } else {
              weeklyEfficiency.push(0);
            }
          }
          rawPercentage = weeklyEfficiency.reduce((sum, e) => sum + e, 0);
        }

        rawPercentage = Math.max(0, Number(rawPercentage) || 0);

        // activePercentage = display value, capped at 100% for the ranking column
        const activePercentage = Math.min(rawPercentage, 100);

        // Always compute it so we can show it to the user.
        const activeDaysScore = totalDays > 0 ? Math.min(Math.round((activeDays / totalDays) * 100), 100) : 0;

        // Calculate total weekly attendance (sum of Week 1 + Week 2 + Week 3 + Week 4)
        const totalWeeklyAttendance = municipalityActionCounts.slice(0, 4).reduce((sum, attended) => {
          return sum + (attended || 0);
        }, 0);

        return {
          ...item,
          activeDays,
          activeDaysScore,
          inactiveDays,
          totalDays,
          activePercentage,   // capped at 100 — for display
          rawPercentage,      // uncapped — for sorting
          totalPatrols,
          totalWeeklyAttendance
        };
      })
      .sort((a, b) => {
        // Jan 2026+: sort by rawPercentage (uncapped) so municipalities with higher total weighted score rank higher
        // March–Oct 2025: sort by total patrols first
        // All others: sort by rawPercentage
        const isMarchToOctober2025Sort = selectedTopPerformersYear === 2025 && selectedTopPerformersMonth >= 2 && selectedTopPerformersMonth <= 9;

        if (isMarchToOctober2025Sort) {
          if (b.totalPatrols !== a.totalPatrols) return b.totalPatrols - a.totalPatrols;
          if (b.activeDays !== a.activeDays) return b.activeDays - a.activeDays;
          return b.rawPercentage - a.rawPercentage;
        } else {
          if (b.rawPercentage !== a.rawPercentage) return b.rawPercentage - a.rawPercentage;
          if (b.activeDays !== a.activeDays) return b.activeDays - a.activeDays;
          return b.totalPatrols - a.totalPatrols;
        }
      })
      .slice(0, 12); // Top 12 performers
  };

  // Function to generate PDF report for Top Performers
  const generateTopPerformersPDF = () => {
    try {
      const topPerformers = getTopPerformers();
      if (topPerformers.length === 0) {
        toast.error('No performance data available to export');
        showError('No performance data available to export');
        return;
      }

      // Create new PDF document
      const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });

      // Set font
      doc.setFont('helvetica');

      // Get page dimensions
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      // Add border around the page
      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(1);
      doc.rect(20, 20, pageWidth - 40, pageHeight - 40);

      // Add title
      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(59, 130, 246); // Blue color
      doc.text('Top Performers Ranking Report', pageWidth / 2, 50, { align: 'center' });

      // Add subtitle
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(0, 0, 0);
      doc.text(`Performance Analysis for ${new Date(selectedTopPerformersYear, selectedTopPerformersMonth).toLocaleDateString("en-US", { month: "long", year: "numeric" })}`, pageWidth / 2, 70, { align: 'center' });

      // Add generation date
      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      doc.text(`Generated on: ${new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      })}`, pageWidth / 2, 85, { align: 'center' });

      // Prepare table data
      const tableData = topPerformers.map((performer, index) => {
        // Use the pre-calculated activePercentage from Criteria tab logic
        const activePercentage = performer.activePercentage;

        return [
          index + 1,
          performer.municipality,
          performer.district,
          performer.activeDays,
          performer.totalPatrols,
          performer.totalWeeklyAttendance || 0,
          `${activePercentage}%`
        ];
      });

      // Add table using autoTable with auto-fit columns
      autoTable(doc, {
        head: [['Rank', 'Municipality', 'District', 'Active\nDays', 'Total\nPatrols', 'Action\nTaken', 'Performance']],
        body: tableData,
        startY: 105,
        margin: { left: 30, right: 30 },
        tableWidth: 'auto',
        styles: {
          fontSize: 9,
          cellPadding: 5,
          halign: 'center',
          valign: 'middle',
          lineColor: [200, 200, 200],
          lineWidth: 0.5
        },
        headStyles: {
          fillColor: [59, 130, 246],
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          fontSize: 9,
          cellPadding: 6,
          halign: 'center'
        },
        columnStyles: {
          0: { halign: 'center', cellWidth: 'auto', minCellWidth: 25 },  // Rank
          1: { halign: 'left', cellWidth: 'auto', minCellWidth: 70 },    // Municipality
          2: { halign: 'center', cellWidth: 'auto', minCellWidth: 60 },  // District
          3: { halign: 'center', cellWidth: 'auto', minCellWidth: 40 },  // Active Days
          4: { halign: 'center', cellWidth: 'auto', minCellWidth: 40 },  // Total Patrols
          5: { halign: 'center', cellWidth: 'auto', minCellWidth: 40 },  // Action Taken
          6: { halign: 'center', cellWidth: 'auto', minCellWidth: 50 }   // Performance
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252]
        },
        didParseCell: function (data) {
          // Color coding for Rank column (Gold, Silver, Bronze)
          if (data.column.index === 0 && data.section === 'body') {
            const rank = parseInt(data.cell.text[0]);
            if (rank === 1) {
              data.cell.styles.fillColor = [255, 215, 0]; // Gold
              data.cell.styles.textColor = [255, 255, 255];
              data.cell.styles.fontStyle = 'bold';
            } else if (rank === 2) {
              data.cell.styles.fillColor = [192, 192, 192]; // Silver
              data.cell.styles.textColor = [0, 0, 0];
              data.cell.styles.fontStyle = 'bold';
            } else if (rank === 3) {
              data.cell.styles.fillColor = [205, 127, 50]; // Bronze
              data.cell.styles.textColor = [255, 255, 255];
              data.cell.styles.fontStyle = 'bold';
            } else {
              data.cell.styles.fillColor = [156, 163, 175]; // Gray
              data.cell.styles.textColor = [255, 255, 255];
              data.cell.styles.fontStyle = 'bold';
            }
          }

          // Color coding for Active Days column (green)
          if (data.column.index === 3 && data.section === 'body') {
            data.cell.styles.textColor = [34, 197, 94]; // Green
            data.cell.styles.fontStyle = 'bold';
          }

          // Color coding for columns
          if (data.column.index === 3 && data.section === 'body') {
            data.cell.styles.textColor = [34, 197, 94]; // Green
            data.cell.styles.fontStyle = 'bold';
          }
          if (data.column.index === 4 && data.section === 'body') {
            data.cell.styles.textColor = [59, 130, 246]; // Blue
            data.cell.styles.fontStyle = 'bold';
          }
          if (data.column.index === 5 && data.section === 'body') {
            data.cell.styles.textColor = [16, 185, 129]; // Emerald
            data.cell.styles.fontStyle = 'bold';
          }
          if (data.column.index === 6 && data.section === 'body') {
            data.cell.styles.textColor = [147, 51, 234]; // Purple
            data.cell.styles.fontStyle = 'bold';
          }
        }
      });

      // Add summary statistics in formal format
      const finalY = doc.lastAutoTable.finalY + 20;

      doc.setFontSize(13);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0, 0, 0);
      doc.text('Summary Statistics', 30, finalY);

      // Calculate summary stats
      const totalActiveDays = topPerformers.reduce((sum, p) => sum + p.activeDays, 0);
      const totalPatrols = topPerformers.reduce((sum, p) => sum + p.totalPatrols, 0);
      const avgActiveDays = (totalActiveDays / topPerformers.length).toFixed(1);
      const avgPatrols = (totalPatrols / topPerformers.length).toFixed(1);
      const avgPercentage = Math.round(topPerformers.reduce((sum, p) => sum + p.activePercentage, 0) / topPerformers.length);

      // Create formal summary table
      const summaryTableData = [
        ['Most Active Municipality', `${topPerformers[0]?.municipality || 'N/A'} (${topPerformers[0]?.activeDays || 0} days)`],
        ['Total Active Days', totalActiveDays.toString()],
        ['Average Active Days', avgActiveDays],
        ['Total Patrols', totalPatrols.toLocaleString()],
        ['Average Patrols', avgPatrols],
        ['Average Performance', `${avgPercentage}%`]
      ];

      autoTable(doc, {
        body: summaryTableData,
        startY: finalY + 8,
        margin: { left: 30, right: 30 },
        theme: 'grid',
        styles: {
          fontSize: 10,
          cellPadding: 6,
          lineColor: [200, 200, 200],
          lineWidth: 0.5,
          halign: 'left',
          valign: 'middle'
        },
        columnStyles: {
          0: {
            fontStyle: 'bold',
            cellWidth: 140,
            fillColor: [248, 250, 252],
            textColor: [0, 0, 0],
            halign: 'left'
          },
          1: {
            cellWidth: 'auto',
            textColor: [0, 0, 0],
            halign: 'left'
          }
        },
        didParseCell: function (data) {
          // Highlight the Most Active Municipality value in green
          if (data.row.index === 0 && data.column.index === 1) {
            data.cell.styles.textColor = [34, 197, 94]; // Green
            data.cell.styles.fontStyle = 'bold';
          }
          // Highlight numeric values
          if (data.column.index === 1 && data.row.index > 0) {
            data.cell.styles.fontStyle = 'bold';
          }
        }
      });

      // Add Performance Formula Context
      let formGuideY = doc.lastAutoTable.finalY + 20;
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0, 0, 0);
      doc.text('How Performance is Calculated:', 30, formGuideY);

      // Spacing between header and the actual formula text block
      formGuideY += 10;
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(80, 80, 80);

      const formulaText = `Performance % is based on action efficiency:
• Action Taken: Average weekly efficiency based on patrols with resolved incidents.
• Formula: Average of weekly action efficiency percentages from Criteria tab.`;

      const splitFormulaText = doc.splitTextToSize(formulaText, pageWidth - 60);
      doc.text(splitFormulaText, 30, formGuideY);

      // Add Performance Status Guide after Formula
      const guideY = formGuideY + (splitFormulaText.length * 12) + 12;
      doc.setFontSize(13);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0, 0, 0);
      doc.text('Performance Status Guide', 30, guideY);

      const guideTableData = [
        ['Outstanding', '90% - 100%', 'Exceptional performance in both active days and action taken.'],
        ['Very Satisfactory', '75% - 89%', 'High level of performance exceeding basic requirements.'],
        ['Satisfactory', '60% - 74%', 'Meets performance standards with steady attendance.'],
        ['Good', '50% - 59%', 'Basic performance meeting minimum expectations.'],
        ['Needs Improvement', '< 50%', 'Performance is below the expected minimum standard.']
      ];

      autoTable(doc, {
        body: guideTableData,
        startY: guideY + 8,
        margin: { left: 30, right: 30 },
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 5, valign: 'middle' },
        columnStyles: {
          0: { fontStyle: 'bold', cellWidth: 100 },
          1: { halign: 'center', cellWidth: 80 },
          2: { cellWidth: 'auto' }
        },
        didParseCell: function (data) {
          if (data.column.index === 0 && data.section === 'body') {
            const status = data.cell.text[0];
            if (status === 'Outstanding') data.cell.styles.textColor = [59, 130, 246];
            if (status === 'Very Satisfactory') data.cell.styles.textColor = [34, 197, 94];
            if (status === 'Satisfactory') data.cell.styles.textColor = [22, 163, 74];
            if (status === 'Good') data.cell.styles.textColor = [245, 158, 11];
            if (status === 'Needs Improvement') data.cell.styles.textColor = [220, 38, 38];
          }
        }
      });

      // Add Prepared By and Approved By sections after guide
      const signatureY = Math.min(doc.lastAutoTable.finalY + 50, pageHeight - 110);

      // Common horizontal padding inside the page border
      const signatureMarginX = 40; // left & right padding from border

      // X positions for the two blocks
      const preparedX = signatureMarginX; // left block
      // Right block: keep a right padding while allowing enough width for the full title on one line
      const approvedX = pageWidth - signatureMarginX - 220;

      if (showTopPerformersSignatures) {
        // Prepared By: aligned using common left padding
        doc.setFontSize(11);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(0, 0, 0);
        doc.text('Prepared By:', preparedX, signatureY);

        // Prepared By name (add ~0.5 inch ≈ 36pt below label)
        doc.setFont('helvetica', 'bold');
        doc.text('Peter Carlos V. Ronquillo', preparedX, signatureY + 36);

        // Prepared By position (smaller gap below name)
        doc.setFont('helvetica', 'normal');
        doc.text('Security Agent I', preparedX, signatureY + 52);

        // Approved By label
        doc.setFontSize(11);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(0, 0, 0);
        doc.text('Approved By:', approvedX, signatureY);

        // Approved By name (add ~0.5 inch ≈ 36pt below label)
        doc.setFont('helvetica', 'bold');
        doc.text('Jeffrey T. Calma', approvedX, signatureY + 36);

        // Approved By position (single line title, kept within right margin)
        doc.setFont('helvetica', 'normal');
        doc.text('OIC - Office of the Provincial Governor', approvedX, signatureY + 52);
      }

      // Add footer
      const footerY = pageHeight - 40;
      doc.setFontSize(8);
      doc.setFont('helvetica', 'italic');
      doc.setTextColor(0, 0, 0);
      doc.text('Report generated by iPatroller Management System', pageWidth / 2, footerY, { align: 'center' });
      doc.text('Page 1 of 1', pageWidth / 2, footerY + 15, { align: 'center' });

      // Save the PDF
      const fileName = `top-performers-ranking-${selectedTopPerformersMonth + 1}-${selectedTopPerformersYear}.pdf`;
      doc.save(fileName);

      toast.success('PDF report generated successfully', {
        description: `Top Performers Ranking report saved as ${fileName}`,
        duration: 3000,
        position: 'top-right',
        style: { background: 'white' },
      });
      showSuccess('PDF report generated successfully!');

    } catch (error) {
      ipatrollerLog('Error generating PDF:', error, 'error');
      toast.error('Failed to generate PDF report', {
        description: 'Please try again or contact support if the issue persists',
        duration: 4000,
        position: 'top-right',
        style: { background: 'white' },
      });
      showError('Failed to generate PDF report');
    }
  };

  // Function to generate PNG/JPEG image for Top Performers
  const generateTopPerformersImage = async (format = 'png') => {
    try {
      setIsGeneratingImage(true);

      // Get the preview element
      const previewElement = document.getElementById('top-performers-table-preview');
      if (!previewElement) {
        toast.error('Preview element not found', {
          description: 'Please try again',
          duration: 3000,
          position: 'top-right',
        });
        return;
      }

      // Add a class to hide the STATUS column during export
      previewElement.classList.add('exporting-image');

      // Options for html-to-image
      const options = {
        quality: 0.95,
        pixelRatio: 2, // Higher quality (2x resolution)
        backgroundColor: '#ffffff',
        cacheBust: true,
        style: {
          // Force styles to ensure proper rendering
          transform: 'scale(1)',
          transformOrigin: 'top left',
        },
      };

      // Generate image based on format
      let dataUrl;
      if (format === 'jpeg') {
        dataUrl = await toJpeg(previewElement, options);
      } else {
        dataUrl = await toPng(previewElement, options);
      }

      // Remove the export class after generating
      previewElement.classList.remove('exporting-image');

      // Convert data URL to blob and download
      const link = document.createElement('a');
      const monthName = new Date(selectedTopPerformersYear, selectedTopPerformersMonth).toLocaleDateString("en-US", { month: "long", year: "numeric" });
      const fileName = `Top_Performers_${monthName.replace(' ', '_')}.${format}`;
      link.download = fileName;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success(`${format.toUpperCase()} image generated successfully`, {
        description: `Top Performers image saved as ${fileName}`,
        duration: 3000,
        position: 'top-right',
        style: { background: 'white' },
      });
      showSuccess(`${format.toUpperCase()} image generated successfully!`);

    } catch (error) {
      console.error('Error generating image:', error);
      // Make sure to remove the class even if there's an error
      const previewElement = document.getElementById('top-performers-table-preview');
      if (previewElement) {
        previewElement.classList.remove('exporting-image');
      }
      toast.error('Failed to generate image', {
        description: error.message || 'Please try again or contact support if the issue persists',
        duration: 4000,
        position: 'top-right',
        style: { background: 'white' },
      });
      showError('Failed to generate image');
    } finally {
      setIsGeneratingImage(false);
    }
  };

  // Function to generate Range PDF report for Top Performers (multiple months)
  const generateRangePDF = async () => {
    try {
      // Create new PDF document
      const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });

      // Get page dimensions
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      // Calculate the range of months to include
      const fromDate = new Date(pdfFromYear, pdfFromMonth);
      const toDate = new Date(pdfToYear, pdfToMonth);

      let currentDate = new Date(fromDate);
      let pageCount = 0;

      // Loop through each month in the range
      while (currentDate <= toDate) {
        const currentMonth = currentDate.getMonth();
        const currentYear = currentDate.getFullYear();

        // Load data for this specific month directly
        console.log(`🔍 Loading data for ${new Date(currentYear, currentMonth).toLocaleDateString("en-US", { month: "long", year: "numeric" })}`);
        const monthData = await loadTopPerformersDataForMonth(currentMonth, currentYear);
        console.log(`📊 Loaded ${monthData.length} performers for ${new Date(currentYear, currentMonth).toLocaleDateString("en-US", { month: "long" })}:`, monthData.slice(0, 3));

        if (pageCount > 0) {
          doc.addPage(); // Add new page for each month after the first
        }
        pageCount++;

        // Add border around the page
        doc.setDrawColor(200, 200, 200);
        doc.setLineWidth(1);
        doc.rect(20, 20, pageWidth - 40, pageHeight - 40);

        // Add title
        doc.setFontSize(20);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(59, 130, 246); // Blue color
        doc.text('Top Performers Ranking Report', pageWidth / 2, 50, { align: 'center' });

        // Add subtitle with current month
        doc.setFontSize(12);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(0, 0, 0);
        doc.text(`Performance Analysis for ${new Date(currentYear, currentMonth).toLocaleDateString("en-US", { month: "long", year: "numeric" })}`, pageWidth / 2, 70, { align: 'center' });

        // Add generation date
        doc.setFontSize(10);
        doc.setTextColor(100, 100, 100);
        doc.text(`Generated on: ${new Date().toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        })}`, pageWidth / 2, 85, { align: 'center' });

        if (monthData && monthData.length > 0) {
          // Prepare table data for this month
          const tableData = monthData.map((performer, index) => {
            const activePercentage = performer.activePercentage;

            const getStatusText = () => {
              if (activePercentage >= 96) return 'Very Satisfactory';
              if (activePercentage >= 86) return 'Very Good';
              if (activePercentage >= 75) return 'Good';
              return 'Needs Improvement';
            };

            return [
              index + 1,
              performer.municipality,
              performer.district,
              performer.activeDays,
              performer.totalPatrols,
              performer.totalWeeklyAttendance || 0,
              `${activePercentage}%`,
              getStatusText()
            ];
          });

          // Add table using autoTable
          autoTable(doc, {
            head: [['Rank', 'Municipality', 'District', 'Active\nDays', 'Total\nPatrols', 'Action\nTaken', 'Performance', 'Status']],
            body: tableData,
            startY: 105,
            margin: { left: 30, right: 30 },
            tableWidth: 'auto',
            styles: {
              fontSize: 9,
              cellPadding: 5,
              halign: 'center',
              valign: 'middle',
              lineColor: [200, 200, 200],
              lineWidth: 0.5
            },
            headStyles: {
              fillColor: [59, 130, 246],
              textColor: [255, 255, 255],
              fontStyle: 'bold',
              fontSize: 9,
              cellPadding: 6,
              halign: 'center'
            },
            columnStyles: {
              0: { halign: 'center', cellWidth: 'auto', minCellWidth: 25 },  // Rank
              1: { halign: 'left', cellWidth: 'auto', minCellWidth: 70 },    // Municipality
              2: { halign: 'center', cellWidth: 'auto', minCellWidth: 60 },  // District
              3: { halign: 'center', cellWidth: 'auto', minCellWidth: 40 },  // Active Days
              4: { halign: 'center', cellWidth: 'auto', minCellWidth: 40 },  // Total Patrols
              5: { halign: 'center', cellWidth: 'auto', minCellWidth: 40 },  // Action Taken
              6: { halign: 'center', cellWidth: 'auto', minCellWidth: 50 },  // Performance
              7: { halign: 'center', cellWidth: 'auto', minCellWidth: 80 }   // Status
            },
            alternateRowStyles: {
              fillColor: [248, 250, 252]
            },
            didParseCell: function (data) {
              // Color coding for Rank column (Gold, Silver, Bronze)
              if (data.column.index === 0 && data.section === 'body') {
                const rank = parseInt(data.cell.text[0]);
                if (rank === 1) {
                  data.cell.styles.fillColor = [255, 215, 0]; // Gold
                  data.cell.styles.textColor = [255, 255, 255];
                  data.cell.styles.fontStyle = 'bold';
                } else if (rank === 2) {
                  data.cell.styles.fillColor = [192, 192, 192]; // Silver
                  data.cell.styles.textColor = [0, 0, 0];
                  data.cell.styles.fontStyle = 'bold';
                } else if (rank === 3) {
                  data.cell.styles.fillColor = [205, 127, 50]; // Bronze
                  data.cell.styles.textColor = [255, 255, 255];
                  data.cell.styles.fontStyle = 'bold';
                } else {
                  data.cell.styles.fillColor = [156, 163, 175]; // Gray
                  data.cell.styles.textColor = [255, 255, 255];
                  data.cell.styles.fontStyle = 'bold';
                }
              }

              // Color coding for status column
              if (data.column.index === 6 && data.section === 'body') {
                const status = data.cell.text[0];
                if (status === 'Very Satisfactory') {
                  data.cell.styles.fillColor = [59, 130, 246];
                  data.cell.styles.textColor = [255, 255, 255];
                } else if (status === 'Very Good') {
                  data.cell.styles.fillColor = [34, 197, 94];
                  data.cell.styles.textColor = [255, 255, 255];
                } else if (status === 'Good') {
                  data.cell.styles.fillColor = [245, 158, 11];
                  data.cell.styles.textColor = [0, 0, 0];
                } else if (status === 'Needs Improvement') {
                  data.cell.styles.fillColor = [239, 68, 68];
                  data.cell.styles.textColor = [255, 255, 255];
                }
              }

              // Color coding for columns
              if (data.column.index === 3 && data.section === 'body') {
                data.cell.styles.textColor = [34, 197, 94]; // Green
                data.cell.styles.fontStyle = 'bold';
              }
              if (data.column.index === 4 && data.section === 'body') {
                data.cell.styles.textColor = [59, 130, 246]; // Blue
                data.cell.styles.fontStyle = 'bold';
              }
              if (data.column.index === 5 && data.section === 'body') {
                data.cell.styles.textColor = [16, 185, 129]; // Emerald
                data.cell.styles.fontStyle = 'bold';
              }
              if (data.column.index === 6 && data.section === 'body') {
                data.cell.styles.textColor = [147, 51, 234]; // Purple
                data.cell.styles.fontStyle = 'bold';
              }
            }
          });

          // Add summary statistics
          const finalY = doc.lastAutoTable.finalY + 40;

          doc.setFontSize(13);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(0, 0, 0);
          doc.text('Summary Statistics', 30, finalY);

          // Calculate summary stats for this month
          const totalActiveDays = monthData.reduce((sum, p) => sum + p.activeDays, 0);
          const totalPatrols = monthData.reduce((sum, p) => sum + p.totalPatrols, 0);
          const avgActiveDays = (totalActiveDays / monthData.length).toFixed(1);
          const avgPatrols = (totalPatrols / monthData.length).toFixed(1);
          const avgPercentage = Math.round(monthData.reduce((sum, p) => sum + p.activePercentage, 0) / monthData.length);

          const summaryTableData = [
            ['Most Active Municipality', `${monthData[0]?.municipality || 'N/A'} (${monthData[0]?.activeDays || 0} days)`],
            ['Total Active Days', totalActiveDays.toString()],
            ['Average Active Days', avgActiveDays],
            ['Total Patrols', totalPatrols.toLocaleString()],
            ['Average Patrols', avgPatrols],
            ['Average Performance', `${avgPercentage}%`]
          ];

          autoTable(doc, {
            body: summaryTableData,
            startY: finalY + 10,
            margin: { left: 30, right: 30 },
            theme: 'grid',
            styles: {
              fontSize: 10,
              cellPadding: 6,
              lineColor: [200, 200, 200],
              lineWidth: 0.5,
              halign: 'left',
              valign: 'middle'
            },
            columnStyles: {
              0: {
                fontStyle: 'bold',
                cellWidth: 140,
                fillColor: [248, 250, 252],
                textColor: [0, 0, 0],
                halign: 'left'
              },
              1: {
                cellWidth: 'auto',
                textColor: [0, 0, 0],
                halign: 'left'
              }
            },
            didParseCell: function (data) {
              if (data.row.index === 0 && data.column.index === 1) {
                data.cell.styles.textColor = [34, 197, 94];
                data.cell.styles.fontStyle = 'bold';
              }
              if (data.column.index === 1 && data.row.index > 0) {
                data.cell.styles.fontStyle = 'bold';
              }
            }
          });

          // Add Performance Status Guide in Range PDF
          const rangeGuideY = doc.lastAutoTable.finalY + 30;
          doc.setFontSize(11);
          doc.setFont('helvetica', 'bold');
          doc.text('Performance Status Guide', 30, rangeGuideY);

          autoTable(doc, {
            body: [
              ['Outstanding', '≥ 90%', 'Exceptional performance'],
              ['Very Satisfactory', '75-89%', 'High level performance'],
              ['Satisfactory', '60-74%', 'Standard performance'],
              ['Good', '50-59%', 'Basic performance'],
              ['Needs Improvement', '< 50%', 'Below standard']
            ],
            startY: rangeGuideY + 10,
            margin: { left: 30, right: 30 },
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 3 },
            columnStyles: { 0: { fontStyle: 'bold', cellWidth: 90 }, 1: { halign: 'center', cellWidth: 60 } }
          });

          // Signatures for range PDF (after guide)
          const rangeSignatureY = Math.min(doc.lastAutoTable.finalY + 40, pageHeight - 90);

          // Common horizontal padding inside the page border
          const rangeSignatureMarginX = 40; // same as single-month

          // X positions for the two blocks
          const rangePreparedX = rangeSignatureMarginX;
          const rangeApprovedX = pageWidth - rangeSignatureMarginX - 220;

          // Prepared By block (left)
          doc.setFontSize(11);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(0, 0, 0);
          doc.text('Prepared By:', rangePreparedX, rangeSignatureY);

          doc.setFont('helvetica', 'bold');
          doc.text('Peter Carlos V. Ronquillo', rangePreparedX, rangeSignatureY + 36);

          doc.setFont('helvetica', 'normal');
          doc.text('Security Agent I', rangePreparedX, rangeSignatureY + 52);

          // Approved By block (right)
          doc.setFontSize(11);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(0, 0, 0);
          doc.text('Approved By:', rangeApprovedX, rangeSignatureY);

          doc.setFont('helvetica', 'bold');
          doc.text('Jeffrey T. Calma', rangeApprovedX, rangeSignatureY + 36);

          doc.setFont('helvetica', 'normal');
          doc.text('OIC - Office of the Provincial Governor', rangeApprovedX, rangeSignatureY + 52);
        } else {
          // No data for this month in range PDF
          doc.setTextColor(100, 100, 100);
          doc.setFontSize(11);
          doc.text('No performance data available for this month', pageWidth / 2, 200, { align: 'center' });
        }

        // Add footer
        const footerY = pageHeight - 40;
        doc.setFontSize(8);
        doc.setFont('helvetica', 'italic');
        doc.setTextColor(0, 0, 0);
        doc.text('Report generated by iPatroller Management System', pageWidth / 2, footerY, { align: 'center' });

        // Calculate total pages
        const totalMonths = Math.ceil((toDate.getYear() - fromDate.getYear()) * 12 + (toDate.getMonth() - fromDate.getMonth())) + 1;
        doc.text(`Page ${pageCount} of ${totalMonths}`, pageWidth / 2, footerY + 15, { align: 'center' });

        // Move to next month
        currentDate.setMonth(currentDate.getMonth() + 1);
      }

      // Save the PDF
      const fromMonthName = new Date(pdfFromYear, pdfFromMonth).toLocaleDateString("en-US", { month: "short" });
      const toMonthName = new Date(pdfToYear, pdfToMonth).toLocaleDateString("en-US", { month: "short" });
      const fileName = `top-performers-range-${fromMonthName}-${toMonthName}-${pdfFromYear}.pdf`;
      doc.save(fileName);

      toast.success('Range PDF report generated successfully', {
        description: `Top Performers Range report saved as ${fileName}`,
        duration: 3000,
        position: 'top-right',
        style: { background: 'white' },
      });
      showSuccess('Range PDF report generated successfully!');

    } catch (error) {
      console.error('Error generating range PDF:', error);
      toast.error('Failed to generate range PDF report', {
        description: 'Please try again or contact support if the issue persists',
        duration: 4000,
        position: 'top-right',
        style: { background: 'white' },
      });
      showError('Failed to generate range PDF report');
      throw error;
    }
  };

  // Helper function to load Top Performers data for a specific month
  const loadTopPerformersDataForMonth = async (month, year) => {
    try {
      console.log(`🔄 loadTopPerformersDataForMonth called for ${new Date(year, month).toLocaleDateString("en-US", { month: "long", year: "numeric" })}`);

      // Load the actual Top Performers data for the specified month/year
      const tempFilteredData = await loadTopPerformersDataDirectly(month, year);
      console.log(`📥 Raw data loaded:`, tempFilteredData.length, 'items');

      if (!tempFilteredData || tempFilteredData.length === 0) {
        console.log(`❌ No data available for ${new Date(year, month).toLocaleDateString("en-US", { month: "long", year: "numeric" })}`);
        return [];
      }

      // Apply the same ranking logic as getTopPerformers() but for this specific month's data
      const isMarchToOctober = month >= 2 && month <= 9;
      console.log(`📅 Month ${month + 1} is ${isMarchToOctober ? 'March-October' : 'Other months'} - using ${isMarchToOctober ? 'Total Patrols' : 'Performance %'} priority`);

      const sortedData = [...tempFilteredData].sort((a, b) => {
        if (isMarchToOctober) {
          // March-October: Primary = Total Patrols, Secondary = Active Days, Tertiary = Performance %
          if (b.totalPatrols !== a.totalPatrols) return b.totalPatrols - a.totalPatrols;
          if (b.activeDays !== a.activeDays) return b.activeDays - a.activeDays;
          return b.activePercentage - a.activePercentage;
        } else {
          // Other months: Primary = Performance %, Secondary = Active Days, Tertiary = Total Patrols
          if (b.activePercentage !== a.activePercentage) return b.activePercentage - a.activePercentage;
          if (b.activeDays !== a.activeDays) return b.activeDays - a.activeDays;
          return b.totalPatrols - a.totalPatrols;
        }
      });

      // Return top 12 performers
      const top12 = sortedData.slice(0, 12);
      console.log(`🏆 Top 3 performers for ${new Date(year, month).toLocaleDateString("en-US", { month: "long" })}:`);
      top12.slice(0, 3).forEach((performer, index) => {
        console.log(`${index + 1}. ${performer.municipality}: ${performer.activeDays} active days, ${performer.totalPatrols} patrols, ${performer.activePercentage}%`);
      });
      return top12;

    } catch (error) {
      console.error('Error loading data for month:', month, year, error);
      return [];
    }
  };

  // Function to directly load Top Performers data for any month/year
  const loadTopPerformersDataDirectly = async (month, year) => {
    try {
      // Create month-year ID for the specified month
      const monthYearId = `${String(month + 1).padStart(2, "0")}-${year}`;
      console.log(`🔍 Loading Firestore data for monthYearId: ${monthYearId}`);

      // Check if it's a locked "No Entry" month
      const lockedNoEntryMonths = [0, 1]; // January, February 2025
      const isLockedNoEntry = lockedNoEntryMonths.includes(month) && year === 2025;

      if (isLockedNoEntry) {
        return []; // No data for locked months
      }

      // Try to get data from Firestore for this specific month
      const monthDocRef = doc(db, 'patrolData', monthYearId);

      // Load patrol data AND Command Center action data in parallel
      const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
      const monthYear = `${monthNames[month]}_${year}`;
      const municipalities = ["Abucay", "Bagac", "Balanga City", "Dinalupihan", "Hermosa", "Limay", "Mariveles", "Morong", "Orani", "Orion", "Pilar", "Samal"];
      // Same logic as main criteria: April to December 2026 and future years count based on after photos
      const isAprilToDecember2026OrLater = 
        (year === 2026 && month >= 3) || 
        (year > 2026 && month >= 3);
      const isMarchToOctoberCurrent = month >= 2 && month <= 9;

      const [snapshot, ccResults] = await Promise.all([
        getDocs(collection(monthDocRef, 'municipalities')),
        Promise.all(municipalities.map(async (municipality) => {
          try {
            const report = await fetchMunicipalWeeklyReport(db, municipality, monthYear);
            const { totalActionTaken } = calculateWeeklyActionCounts(report.weeklyReportData, month, year);
            return { municipality, totalActionTaken };
          } catch {
            return { municipality, totalActionTaken: 0 };
          }
        }))
      ]);

      const actionDataMap = {};
      ccResults.forEach(({ municipality, totalActionTaken }) => {
        actionDataMap[municipality] = totalActionTaken;
      });

      const firestoreData = [];

      snapshot.forEach((doc) => {
        const data = doc.data();
        if (data) {
          firestoreData.push({
            id: doc.id,
            ...data
          });
        }
      });

      console.log(`📦 Found ${firestoreData.length} documents in Firestore for ${monthYearId}`);

      // If no Firestore data, create default structure
      if (firestoreData.length === 0) {
        const defaultData = [];
        Object.entries(municipalitiesByDistrict).forEach(([district, municipalities]) => {
          municipalities.forEach((municipality) => {
            defaultData.push({
              id: `${district}-${municipality}`,
              municipality,
              district,
              data: new Array(31).fill(0), // Default to 0 patrols
              totalPatrols: 0,
              activeDays: 0,
              inactiveDays: 0,
              activePercentage: 0,
            });
          });
        });
        return defaultData;
      }

      // Process the Firestore data to ensure it has all the calculated fields
      const processedData = firestoreData.map(item => {
        // Always recalculate the fields to ensure they're correct for this month
        console.log(`🔧 Processing ${item.municipality} for ${new Date(year, month).toLocaleDateString("en-US", { month: "long" })}`);
        console.log(`📊 Raw item data:`, { totalPatrols: item.totalPatrols, activeDays: item.activeDays, activePercentage: item.activePercentage });

        // Always recalculate instead of using stored values
        if (true) { // Changed from checking undefined to always recalculate
          // Calculate from raw data if needed
          const dailyData = item.data || [];
          console.log(`📅 ${item.municipality} daily data (first 10 days):`, dailyData.slice(0, 10));
          const totalPatrols = dailyData.reduce((sum, day) => sum + (day || 0), 0);
          const activeDays = dailyData.filter(day => (day || 0) >= DAILY_ACTIVE_COUNT).length;
          console.log(`📈 ${item.municipality}: ${totalPatrols} total patrols, ${activeDays} active days from ${dailyData.length} days`);

          // Calculate performance percentage based on month type
          const isMarchToOctober = month >= 2 && month <= 9;
          let activePercentage = 0;

          if (isMarchToOctober) {
            // March-October: (Total Patrols / Expected Max Patrols) × 100 - CAPPED AT 100%
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            const expectedMaxPatrols = daysInMonth * DAILY_ACTIVE_COUNT;
            const rawPercentage = expectedMaxPatrols > 0 ? Math.round((totalPatrols / expectedMaxPatrols) * 100) : 0;
            activePercentage = Math.min(rawPercentage, 100); // Cap at 100%
            console.log(`🧮 ${item.municipality}: ${totalPatrols} patrols / ${expectedMaxPatrols} expected = ${rawPercentage}% → capped at ${activePercentage}%`);
          } else {
            // Other months: Use existing percentage or calculate from active days
            activePercentage = item.activePercentage || (dailyData.length > 0 ? Math.round((activeDays / dailyData.length) * 100) : 0);
            console.log(`🧮 ${item.municipality}: ${activeDays} active days / ${dailyData.length} total days = ${activePercentage}%`);
          }

          return {
            ...item,
            totalPatrols,
            activeDays,
            activePercentage,
            totalActionTaken: actionDataMap[item.municipality] || 0
          };
        }

        return item;
      });

      return processedData;

    } catch (error) {
      console.error('Error loading direct data for month:', month, year, error);
      return [];
    }
  };

  const filteredData = patrolData
    .filter((item) => {
      const matchesDistrict =
        selectedDistrict === "ALL" || item.district === selectedDistrict;
      const matchesSearch = item.municipality
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
      return matchesDistrict && matchesSearch;
    })
    .sort((a, b) => {
      // Sort by district first, then by municipality order within each district
      const districtOrder = ["1ST DISTRICT", "2ND DISTRICT", "3RD DISTRICT"];
      const districtA = districtOrder.indexOf(a.district);
      const districtB = districtOrder.indexOf(b.district);
      if (districtA !== districtB) {
        return districtA - districtB;
      }
      // Sort by municipality order within district
      const municipalitiesInDistrict = municipalitiesByDistrict[a.district];
      const municipalityA = municipalitiesInDistrict.indexOf(a.municipality);
      const municipalityB = municipalitiesInDistrict.indexOf(b.municipality);
      return municipalityA - municipalityB;
    });

  // Group filtered data by district
  const groupedData = filteredData.reduce((acc, item) => {
    if (!acc[item.district]) {
      acc[item.district] = [];
    }
    acc[item.district].push(item);
    return acc;
  }, {});

  const getDistrictSummary = (district) => {
    const districtData = patrolData.filter(
      (item) => item.district === district,
    );
    const totalPatrols = districtData.reduce(
      (sum, item) => sum + item.totalPatrols,
      0,
    );
    const totalActive = districtData.reduce(
      (sum, item) => sum + item.activeDays,
      0,
    );
    const totalInactive = districtData.reduce(
      (sum, item) => sum + item.inactiveDays,
      0,
    );
    const avgActivePercentage =
      districtData.length > 0
        ? Math.round(
          districtData.reduce((sum, item) => sum + item.activePercentage, 0) /
          districtData.length,
        )
        : 0;
    return {
      totalPatrols,
      totalActive,
      totalInactive,
      avgActivePercentage,
      municipalityCount: districtData.length,
    };
  };

  // Calculate active and inactive counts per day, then sum for the month
  // This shows cumulative monthly totals: how many municipalities were active/inactive each day
  const { activeDays, inactiveDays } = (() => {
    let totalActive = 0;
    let totalInactive = 0;
    let totalWarning = 0;

    // Iterate through each day of the month
    const daysInMonth = selectedDates.length;
    for (let dayIndex = 0; dayIndex < daysInMonth; dayIndex++) {
      let activeMunicipalitiesThisDay = 0;
      let inactiveMunicipalitiesThisDay = 0;
      let warningMunicipalitiesThisDay = 0;

      // For each day, count how many municipalities are active/inactive
      patrolData.forEach((municipality) => {
        const patrols = municipality.data[dayIndex];

        // Only count if there's actual patrol data (not null/undefined)
        if (patrols !== null && patrols !== undefined && patrols !== '') {
          if (patrols >= DAILY_ACTIVE_COUNT) {
            activeMunicipalitiesThisDay++;
          }
          else if (patrols === DAILY_WARNING_COUNT) {
            warningMunicipalitiesThisDay++;
          }
          else {
            inactiveMunicipalitiesThisDay++;
          }
        }
      });

      // Add this day's counts to the monthly total
      totalActive += activeMunicipalitiesThisDay;
      totalInactive += inactiveMunicipalitiesThisDay;
    }

    return { activeDays: totalActive, inactiveDays: totalInactive };
  })();

  const overallSummary = {
    totalPatrols: patrolData.reduce((sum, item) => sum + item.totalPatrols, 0),
    totalActive: activeDays, // Total number of active days across all municipalities
    totalInactive: inactiveDays, // Total number of inactive days (only counting days with patrols < required barangays)
    avgActivePercentage:
      patrolData.length > 0
        ? Math.round(
          (activeDays / (activeDays + inactiveDays)) * 100
        )
        : 0,
    municipalityCount: patrolData.length,
  };

  // Generate preview data for the report based on IPatroller daily counts
  const generatePreviewData = () => {
    const months = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];

    // Calculate additional statistics based on daily counts
    const totalDaysInMonth = selectedDates.length;
    const totalPossibleDays = patrolData.length * totalDaysInMonth;
    const daysWithData = patrolData.reduce((acc, municipality) => {
      return acc + municipality.data.filter(day => day !== null && day !== undefined && day !== '').length;
    }, 0);

    const previewData = {
      title: "I-Patroller Monthly Summary Report",
      generatedDate: new Date().toLocaleDateString(),
      month: months[selectedMonth],
      year: selectedYear,
      reportPeriod: new Date(selectedYear, selectedMonth).toLocaleDateString("en-US", { month: "long", year: "numeric" }),
      dataSource: "Based on IPatroller Daily Counts",
      totalDaysInMonth,
      totalPossibleDays,
      daysWithData,
      dataCompleteness: totalPossibleDays > 0 ? Math.round((daysWithData / totalPossibleDays) * 100) : 0,
      overallSummary: overallSummary,
      districtSummary: Object.keys(groupedData).map(district => ({
        district,
        ...getDistrictSummary(district)
      })),
      municipalityPerformance: patrolData.map(item => ({
        municipality: item.municipality,
        district: item.district,
        requiredBarangays: barangayCounts[item.municipality] || 0,
        totalPatrols: item.totalPatrols,
        activeDays: item.activeDays,
        inactiveDays: item.inactiveDays,
        activePercentage: item.activePercentage,
        dailyData: item.data // Include daily data for reference
      }))
    };

    // Log to verify data source
    // Generate summary report based on IPatroller daily counts
    const reportData = {
      totalMunicipalities: patrolData.length,
      totalDaysInMonth: totalDaysInMonth,
      daysWithData: daysWithData,
      dataCompleteness: previewData.dataCompleteness + '%',
      overallSummary: overallSummary
    };

    setPreviewData(previewData);
    setShowPrintPreview(true);
  };

  // Generate Monthly Summary Report
  const generateMonthlySummaryReport = () => {
    setIsGeneratingReport(true);

    try {
      const doc = new jsPDF('p', 'mm', 'a4');
      const months = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
      ];

      // Header - Centered with tighter top spacing
      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      const pageWidth = doc.internal.pageSize.width;
      const titleWidth = doc.getTextWidth('I-Patroller Monthly Summary Report');
      doc.text('I-Patroller Monthly Summary Report', (pageWidth - titleWidth) / 2, 20);

      // Report details - tighter vertical spacing
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      const generatedText = `Generated: ${new Date().toLocaleDateString()}`;
      const monthText = `Month: ${months[selectedMonth]} ${selectedYear}`;
      const periodText = `Report Period: ${new Date(selectedYear, selectedMonth).toLocaleDateString("en-US", { month: "long", year: "numeric" })}`;
      const dataSourceText = `Data Source: Based on IPatroller Daily Counts`;

      // Calculate data completeness
      const totalDaysInMonth = selectedDates.length;
      const totalPossibleDays = patrolData.length * totalDaysInMonth;
      const daysWithData = patrolData.reduce((acc, municipality) => {
        return acc + municipality.data.filter(day => day !== null && day !== undefined && day !== '').length;
      }, 0);
      const dataCompleteness = totalPossibleDays > 0 ? Math.round((daysWithData / totalPossibleDays) * 100) : 0;
      const completenessText = `Data Completeness: ${dataCompleteness}% (${daysWithData} of ${totalPossibleDays} possible days)`;

      const generatedWidth = doc.getTextWidth(generatedText);
      const monthWidth = doc.getTextWidth(monthText);
      const periodWidth = doc.getTextWidth(periodText);
      const dataSourceWidth = doc.getTextWidth(dataSourceText);
      const completenessWidth = doc.getTextWidth(completenessText);

      doc.text(generatedText, (pageWidth - generatedWidth) / 2, 30);
      doc.text(monthText, (pageWidth - monthWidth) / 2, 36);
      doc.text(periodText, (pageWidth - periodWidth) / 2, 42);
      doc.text(dataSourceText, (pageWidth - dataSourceWidth) / 2, 48);
      doc.text(completenessText, (pageWidth - completenessWidth) / 2, 54);

      // District Summary Table - matching preview format
      if (Object.keys(groupedData).length > 0) {
        doc.setFontSize(16);
        doc.setFont('helvetica', 'bold');
        doc.text('District Summary', 20, 55);

        const districtTableData = Object.keys(groupedData).map(district => {
          const summary = getDistrictSummary(district);
          return [
            district,
            summary.municipalityCount.toString(),
            summary.totalPatrols.toLocaleString(),
            summary.totalActive.toString(),
            summary.totalInactive.toString(),
            `${summary.avgActivePercentage}%`
          ];
        });

        autoTable(doc, {
          head: [['District', 'Municipalities', 'Total Patrols', 'Active Days', 'Inactive Days', 'Avg Active %']],
          body: districtTableData,
          startY: 60,
          styles: {
            fontSize: 9,
            cellPadding: 2,
            overflow: 'linebreak',
            halign: 'left',
            lineColor: [0, 0, 0],
            lineWidth: 0.1
          },
          headStyles: {
            fillColor: [59, 130, 246], // Blue background like preview
            fontStyle: 'bold',
            textColor: [255, 255, 255],
            fontSize: 10,
            lineColor: [0, 0, 0],
            lineWidth: 0.1
          },
          alternateRowStyles: {
            fillColor: [248, 250, 252] // Light gray alternating rows like preview
          },
          columnStyles: {
            0: { cellWidth: 'auto', halign: 'left' },
            1: { cellWidth: 'auto', halign: 'center' },
            2: { cellWidth: 'auto', halign: 'center' },
            3: { cellWidth: 'auto', halign: 'center' },
            4: { cellWidth: 'auto', halign: 'center' },
            5: { cellWidth: 'auto', halign: 'center' }
          },
          margin: { left: 20, right: 20 },
          tableWidth: 'auto',
          showHead: 'everyPage',
          pageBreak: 'auto',
          didDrawPage: function (data) {
            // Add page numbers
            const pageCount = doc.internal.getNumberOfPages();
            const currentPage = doc.internal.getCurrentPageInfo().pageNumber;
            doc.setFontSize(8);
            doc.text(`Page ${currentPage} of ${pageCount}`, 20, doc.internal.pageSize.height - 10);
          }
        });
      }

      if (patrolData.length > 0) {
        // Overall Summary Statistics - auto-fit table layout
        const summaryY = doc.lastAutoTable ? doc.lastAutoTable.finalY + 10 : 200;

        // Separator
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.5);
        doc.line(20, summaryY, pageWidth - 20, summaryY);

        doc.setFontSize(16);
        doc.setFont('helvetica', 'bold');
        doc.text('Overall Summary Statistics', 20, summaryY + 10);

        // Two-column key/value table that auto-fits to page width
        const summaryRows = [
          ['Total Patrols', overallSummary.totalPatrols.toLocaleString(), 'Average Active Percentage', `${overallSummary.avgActivePercentage}%`],
          ['Total Active Days', overallSummary.totalActive.toLocaleString(), 'Total Municipalities', `${overallSummary.municipalityCount}`],
          ['Total Inactive Days', overallSummary.totalInactive.toLocaleString(), '', '']
        ];

        autoTable(doc, {
          head: [['Metric', 'Value', 'Metric', 'Value']],
          body: summaryRows,
          startY: summaryY + 16,
          margin: { left: 20, right: 20 },
          tableWidth: 'auto',
          styles: { fontSize: 9, cellPadding: 3, lineWidth: 0.1, lineColor: [0, 0, 0] },
          headStyles: { fillColor: [243, 244, 246], textColor: [0, 0, 0], fontStyle: 'bold' },
          columnStyles: {
            0: { cellWidth: 'auto', halign: 'left' },
            1: { cellWidth: 'auto', halign: 'center' },
            2: { cellWidth: 'auto', halign: 'left' },
            3: { cellWidth: 'auto', halign: 'center' }
          }
        });

      } else {
        // No data message
        const finalY = doc.lastAutoTable ? doc.lastAutoTable.finalY + 10 : 200;
        doc.setFontSize(12);
        doc.setFont('helvetica', 'italic');
        doc.text('No patrol data available for the selected period.', 20, finalY);

        // Overall Summary Statistics - even when no data, show as auto-fit table
        const summaryY = finalY + 10;

        // Separator
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.5);
        doc.line(20, summaryY, pageWidth - 20, summaryY);

        doc.setFontSize(16);
        doc.setFont('helvetica', 'bold');
        doc.text('Overall Summary Statistics', 20, summaryY + 10);

        const summaryRowsNoData = [
          ['Total Patrols', overallSummary.totalPatrols.toLocaleString(), 'Average Active Percentage', `${overallSummary.avgActivePercentage}%`],
          ['Total Active Days', overallSummary.totalActive.toLocaleString(), 'Total Municipalities', `${overallSummary.municipalityCount}`],
          ['Total Inactive Days', overallSummary.totalInactive.toLocaleString(), '', '']
        ];

        autoTable(doc, {
          head: [['Metric', 'Value', 'Metric', 'Value']],
          body: summaryRowsNoData,
          startY: summaryY + 16,
          margin: { left: 20, right: 20 },
          tableWidth: 'auto',
          styles: { fontSize: 9, cellPadding: 3, lineWidth: 0.1, lineColor: [0, 0, 0] },
          headStyles: { fillColor: [243, 244, 246], textColor: [0, 0, 0], fontStyle: 'bold' },
          columnStyles: {
            0: { cellWidth: 'auto', halign: 'left' },
            1: { cellWidth: 'auto', halign: 'center' },
            2: { cellWidth: 'auto', halign: 'left' },
            3: { cellWidth: 'auto', halign: 'center' }
          }
        });
      }

      // Save the PDF
      const fileName = `ipatroller-monthly-summary-${months[selectedMonth]}-${selectedYear}.pdf`;
      doc.save(fileName);

      // Show success toast
      toast.success('Monthly Summary Report Generated', {
        description: `Report saved as ${fileName}`,
        duration: 3000,
        position: 'top-right',
        style: { background: 'white' },
      });
      showSuccess('Monthly Summary Report Generated!');

    } catch (error) {
      ipatrollerLog('Error generating report:', error, 'error');
      toast.error('Failed to generate report', {
        description: error.message || 'An error occurred while generating the report',
        duration: 4000,
        position: 'top-right',
        style: { background: 'white' },
      });
      showError('Failed to generate report');
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const loadPatrolDataDirectly = async (month, year) => {
    try {
      const monthYearId = `${String(month + 1).padStart(2, "0")}-${year}`;
      const lockedNoEntryMonths = [0, 1];
      const isLockedNoEntry = lockedNoEntryMonths.includes(month) && year === 2025;

      const datesForMonth = generateDates(month, year);

      if (isLockedNoEntry) {
        const lockedData = [];
        Object.entries(municipalitiesByDistrict).forEach(([district, municipalities]) => {
          municipalities.forEach((municipality) => {
            lockedData.push({
              id: `${district}-${municipality}`,
              municipality,
              district,
              data: datesForMonth.map(() => null),
            });
          });
        });
        return lockedData;
      }

      const monthDocRef = doc(db, 'patrolData', monthYearId);
      const municipalitiesRef = collection(monthDocRef, 'municipalities');
      const snapshot = await getDocs(municipalitiesRef);
      const firestoreData = [];

      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (data) {
          firestoreData.push({
            id: docSnap.id,
            ...data,
          });
        }
      });

      const allMunicipalitiesData = [];
      Object.entries(municipalitiesByDistrict).forEach(([district, municipalities]) => {
        municipalities.forEach((municipality) => {
          const existingData = firestoreData.find(item => item.municipality === municipality && item.district === district);
          const rawData = existingData?.data;
          const normalizedData = Array.isArray(rawData) ? rawData.slice(0, datesForMonth.length) : [];
          while (normalizedData.length < datesForMonth.length) normalizedData.push(null);

          allMunicipalitiesData.push({
            id: existingData?.id || `${district}-${municipality}`,
            municipality,
            district,
            data: normalizedData,
          });
        });
      });

      return allMunicipalitiesData;
    } catch (error) {
      console.error('Error loading patrol data directly:', month, year, error);
      return [];
    }
  };

  const exportDailyCountsToExcel = async (month, year) => {
    setIsExportingDailyCounts(true);
    try {
      const exportData = await loadPatrolDataDirectly(month, year);
      if (!exportData || exportData.length === 0) {
        toast.error('No daily count data available to export');
        showError('No daily count data available to export');
        return;
      }

      const dates = generateDates(month, year);
      const headerRow = [
        'Municipality',
        'District',
        ...dates.map(d => `${d.dayName} ${d.dayNumber}`),
      ];

      const rows = exportData.map(item => {
        const row = [item.municipality, item.district];
        dates.forEach((_, idx) => {
          const v = item.data?.[idx];
          row.push(v === undefined || v === null ? '' : v);
        });
        return row;
      });

      const aoa = [headerRow, ...rows];
      const sheet = XLSX.utils.aoa_to_sheet(aoa);
      const wb = XLSX.utils.book_new();
      const monthLabel = new Date(year, month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      XLSX.utils.book_append_sheet(wb, sheet, 'Daily Counts');
      const fileName = `Daily_Counts_${monthLabel.replace(/\s+/g, '_')}.xlsx`;
      XLSX.writeFile(wb, fileName);

      toast.success('Excel exported successfully', {
        description: `Saved as ${fileName}`,
        duration: 3000,
        position: 'top-right',
        style: { background: 'white' },
      });
      showSuccess('Excel exported successfully!');
      setShowDailyCountsExportModal(false);
    } catch (error) {
      console.error('Failed to export daily counts to Excel', error);
      toast.error('Failed to export Excel', {
        description: error?.message || 'Please try again',
        duration: 4000,
        position: 'top-right',
        style: { background: 'white' },
      });
      showError('Failed to export Excel');
    } finally {
      setIsExportingDailyCounts(false);
    }
  };

  return (
    <Layout onLogout={onLogout} onNavigate={onNavigate} currentPage={currentPage}>
      {/* CSS for hiding STATUS column during image export */}
      <style>{`
        #top-performers-table-preview.exporting-image .status-column {
          display: none !important;
        }
      `}</style>
      <div className="flex h-full flex-col overflow-hidden">
        {/* Header */}
        <PageHeader
          icon={Car}
          eyebrow={
            <>
              <ToneBadge tone="blue" icon={Shield}>Patrol operations</ToneBadge>
              <span className="text-xs text-muted-foreground">{filteredData.length} municipalities</span>
              {false && (
                <div className="flex items-center gap-2">
                  <Dot
                    tone={firestoreStatus === 'connected' ? 'emerald' :
                      firestoreStatus === 'connecting' ? 'amber' :
                        firestoreStatus === 'error' ? 'rose' : 'slate'}
                    className="text-xs font-medium text-slate-600"
                  >
                    {firestoreStatus === 'connected' ? 'Firestore Connected' :
                      firestoreStatus === 'connecting' ? 'Connecting to Firestore...' :
                        firestoreStatus === 'error' ? 'Firestore Error - Using Local' :
                          'Offline Mode - Local Storage'}
                  </Dot>
                  {firestoreStatus === 'error' && (
                    <Button
                      onClick={loadPatrolDataFromFirestore}
                      size="xs"
                      variant="outline"
                    >
                      <Wifi />
                      Retry
                    </Button>
                  )}
                </div>
              )}
            </>
          }
          title="I-Patroller Management"
          description={`${new Date(selectedYear, selectedMonth).toLocaleDateString(
            "en-US",
            { month: "long", year: "numeric" },
          )} • Patrol activity dashboard`}
          actions={
            <>
              <Button variant="outline" onClick={() => setShowTopPerformersModal(true)}>
                <Target />
                Top performers
              </Button>
              <Button onClick={() => syncToFirestore()} disabled={loading}>
                <Save />
                Save data
              </Button>
            </>
          }
        >
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="h-auto max-w-full justify-start overflow-x-auto">
              <TabsTrigger value="daily" className="flex-none gap-2 px-3 py-1.5">
                <Calendar />
                Daily counts
              </TabsTrigger>
              <TabsTrigger value="criteria" className="flex-none gap-2 px-3 py-1.5">
                <CheckCircle />
                Criteria
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </PageHeader>

        <PageBody className="space-y-4">
          {/* Filters, legend and export */}
          <Toolbar>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              {/* Month/Year Filter - visible on all tabs */}
              <div className="flex items-center gap-2">
                <SimpleSelect
                  ariaLabel="Month"
                  value={selectedMonth}
                  onChange={setSelectedMonth}
                  options={MONTH_OPTIONS}
                  className="w-full sm:w-40"
                />
                <SimpleSelect
                  ariaLabel="Year"
                  value={selectedYear}
                  onChange={setSelectedYear}
                  options={buildYearOptions(YEAR_OPTIONS_START, YEAR_OPTIONS_END)}
                  className="w-28 shrink-0"
                />
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border bg-slate-50 px-3 py-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                  <BarChart3 className="size-3.5 text-primary" />
                  Required counts per day
                </span>
                <Dot tone="emerald">14 = Active</Dot>
                <Dot tone="amber">13 = Warning</Dot>
                <Dot tone="rose">12 = Inactive</Dot>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {activeTab === "daily" && (
                <Button
                  onClick={() => {
                    setDailyCountsExportMonth(selectedMonth);
                    setDailyCountsExportYear(selectedYear);
                    setShowDailyCountsExportModal(true);
                  }}
                  variant="outline"
                  className="w-full md:w-auto"
                >
                  <FileSpreadsheet />
                  Export Excel
                </Button>
              )}
              {activeTab === "criteria" && (
                <Button
                  onClick={generateCriteriaPdf}
                  variant="outline"
                  className="w-full md:w-auto"
                  disabled={isGeneratingPdf}
                >
                  {isGeneratingPdf ? (
                    <>
                      <Loader2 className="animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <FileText />
                      Generate PDF
                    </>
                  )}
                </Button>
              )}
            </div>
          </Toolbar>

          {/* Patrol Data Table */}
          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="border-b px-5 py-4 [.border-b]:pb-4">
              <CardTitle className="text-base">
                {new Date(selectedYear, selectedMonth).toLocaleDateString(
                  "en-US",
                  { month: "long", year: "numeric" },
                )} patrol data
              </CardTitle>
              <CardDescription>
                {activeTab === "daily"
                  ? "Daily patrol counts per municipality"
                  : "Weekly reporting criteria and efficiency per municipality"}
              </CardDescription>
              <CardAction>
                <ToneBadge tone="slate">{filteredData.length} municipalities</ToneBadge>
              </CardAction>

              {/* Action Taken Data Status - HIDDEN */}
              {/* {Object.keys(commandCenterActionData).length > 0 && (
              <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center gap-2 text-sm text-green-800">
                  <CheckCircle className="w-4 h-4" />
                  <span className="font-medium">Command Center Integration:</span>
                  <span className="text-gray-600">
                    Action Taken data loaded for {Object.keys(commandCenterActionData).length} municipalities
                  </span>
                  <span className="text-gray-500">•</span>
                  <span className="text-xs text-gray-600">
                    "No. of Report Attended / Week" now shows Action Taken counts from Command Center for entries that have both before and after photos. Multiple after photos per entry are counted individually.
                  </span>
                </div>
              </div>
            )} */}
            </CardHeader>

            <CardContent className="px-0">
              <Table className="min-w-full">
                <TableHeader>
                  <TableRow>
                    {activeTab === "daily" ? (
                      <>
                        <TableHead className="sticky left-0 z-10 min-w-[220px] bg-slate-50 pl-5">
                          Municipality
                        </TableHead>
                        <TableHead>
                          District
                        </TableHead>
                        {selectedDates.map((date, index) => (
                          <TableHead
                            key={index}
                            className={cn("px-2 text-center", date.isCurrentDay && "bg-blue-50 text-primary")}
                          >
                            {date.dayName} {date.dayNumber}
                          </TableHead>
                        ))}
                      </>
                    ) : (
                      <>
                        <TableHead className={cn(CRITERIA_HEAD, "w-16 pl-5")}>Number</TableHead>
                        <TableHead className={cn(CRITERIA_HEAD, "min-w-[180px] text-left")}>Municipality / City</TableHead>
                        <TableHead className={cn(CRITERIA_HEAD, "min-w-[100px]")}>
                          <div className="leading-tight">Number of<br />Barangay</div>
                        </TableHead>
                        <TableHead className={cn(CRITERIA_HEAD, "min-w-[120px]")}>
                          <div className="leading-tight">Minimum<br />Number of<br />Reports<br />(Constant)/<br />Day</div>
                        </TableHead>
                        <TableHead className={cn(CRITERIA_HEAD, "min-w-[120px]")}>
                          <div className="leading-tight">Target no. of<br />Barangays<br />per Day</div>
                        </TableHead>
                        <TableHead className={cn(CRITERIA_HEAD, "min-w-[100px]")}>
                          <div className="leading-tight">No. of<br />Days to<br />Complete<br />a C/M</div>
                        </TableHead>
                        <TableHead className={cn(CRITERIA_HEAD, "min-w-[120px]")}>
                          <div className="leading-tight">Frequency<br />of Visit<br />for Every<br />Barangay<br />Within a<br />Week</div>
                        </TableHead>
                        <TableHead className={cn(CRITERIA_HEAD, "min-w-[120px]")}>
                          <div className="leading-tight">Minimum<br />Number of<br />Reports<br />(Constant)/<br />Week</div>
                        </TableHead>
                        <TableHead colSpan="4" className={cn(CRITERIA_HEAD, "border-l px-2")}>
                          <div className="leading-tight mb-2">Actual No. of Report / Week</div>
                          <div className="flex justify-around text-[10px] font-medium text-slate-400">
                            <span className="w-12">Week 1</span>
                            <span className="w-12">Week 2</span>
                            <span className="w-12">Week 3</span>
                            <span className="w-12">Week 4</span>
                          </div>
                        </TableHead>
                        <TableHead colSpan="4" className={cn(CRITERIA_HEAD, "border-l px-2")}>
                          <div className="leading-tight mb-2">No. of Report Attended / Week</div>
                          <div className="flex justify-around text-[10px] font-medium text-slate-400">
                            <span className="w-12">Week 1</span>
                            <span className="w-12">Week 2</span>
                            <span className="w-12">Week 3</span>
                            <span className="w-12">Week 4</span>
                          </div>
                        </TableHead>
                        <TableHead colSpan="4" className={cn(CRITERIA_HEAD, "border-l px-2")}>
                          <div className="leading-tight mb-2">% of Efficiency<br />(Minimum Number of Reports / Week) /<br />(No. of Report Attended / Week) * 100</div>
                          <div className="flex justify-around text-[10px] font-medium text-slate-400">
                            <span className="w-12">Week 1</span>
                            <span className="w-12">Week 2</span>
                            <span className="w-12">Week 3</span>
                            <span className="w-12">Week 4</span>
                          </div>
                        </TableHead>
                        <TableHead className={cn(CRITERIA_HEAD, "min-w-[100px] border-l pr-5")}>
                          <div className="leading-tight">Overall<br />Average</div>
                        </TableHead>
                      </>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Object.keys(groupedData).map((district) => (
                    <React.Fragment key={district}>
                      {/* District Header */}
                      <TableRow className="bg-slate-50/70 hover:bg-slate-50/70">
                        <TableCell
                          colSpan={
                            activeTab === "daily" ? selectedDates.length + 2 : 21
                          }
                          className="p-0"
                        >
                          <div className="sticky left-0 flex w-fit items-center gap-2.5 px-5 py-2">
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={expandedDistricts[district] ? `Collapse ${district}` : `Expand ${district}`}
                              aria-expanded={!!expandedDistricts[district]}
                              onClick={() =>
                                toggleDistrictExpansion(district)
                              }
                              className={expandedDistricts[district] ? 'bg-slate-200/60' : ''}
                            >
                              {expandedDistricts[district] ? (
                                <ChevronUp className="text-slate-600" />
                              ) : (
                                <ChevronDown className="text-slate-600" />
                              )}
                            </Button>
                            <Building2 className="size-4 text-slate-500" />
                            <span className="text-sm font-semibold text-slate-900">
                              {district}
                            </span>
                            <ToneBadge tone="slate">
                              {groupedData[district].length} municipalities
                            </ToneBadge>
                          </div>
                        </TableCell>
                      </TableRow>
                      {/* Municipality Rows */}
                      {expandedDistricts[district] &&
                        groupedData[district].map((item, idx) => (
                          <TableRow key={item.id}>
                            {activeTab === "daily" ? (
                              <>
                                <TableCell className="sticky left-0 z-10 bg-white pl-5 shadow-[1px_0_0_0_var(--color-slate-100)]">
                                  <div className="flex items-center gap-3">
                                    <MapPin className="size-4 shrink-0 text-slate-400" />
                                    <div className="min-w-0">
                                      <span className="font-medium text-slate-900">
                                        {item.municipality}
                                      </span>
                                      <div className="text-xs text-muted-foreground">
                                        {barangayCounts[item.municipality] || 0} barangays • {daysToCompleteCM[item.municipality] || 0} days C/M • {weeklyVisitFrequency[item.municipality] || 0}x/week
                                      </div>
                                    </div>
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <ToneBadge tone="slate">
                                    {item.district}
                                  </ToneBadge>
                                </TableCell>
                              </>
                            ) : null}
                            {activeTab === "daily" ? (
                              // Daily Counts Tab - Show all date columns
                              selectedDates.map((date, index) => (
                                <TableCell key={index} className={cn("px-2 py-2 text-center", date.isCurrentDay && "bg-blue-50/50")}>
                                  <div className="flex flex-col items-center gap-1">
                                    <Input
                                      id={`patrol-data-${item.municipality}-${index}`}
                                      name={`patrol-data-${item.municipality}-${index}`}
                                      type="number"
                                      min="0"
                                      value={item.data[index] !== null && item.data[index] !== undefined ? item.data[index] : ""}
                                      onChange={(e) => {
                                        const inputValue = e.target.value;
                                        let parsedValue;

                                        if (inputValue === "" || inputValue === null) {
                                          parsedValue = null; // Empty input = No Entry
                                        } else {
                                          const num = parseInt(inputValue);
                                          parsedValue = isNaN(num) ? null : num; // Valid number or null
                                        }

                                        handleAddPatrolData(
                                          item.municipality,
                                          item.district,
                                          index,
                                          parsedValue
                                        );
                                      }}
                                      disabled={item.isLocked || ([0, 1].includes(selectedMonth) && selectedYear === 2025)}
                                      className={cn(
                                        "h-8 w-16 px-1 text-center text-xs tabular-nums md:text-xs",
                                        (item.isLocked || ([0, 1].includes(selectedMonth) && selectedYear === 2025)) && "bg-slate-100"
                                      )}
                                    />
                                    <PatrolStatusBadge status={getStatusText(item.data[index], item.municipality)} />
                                  </div>
                                </TableCell>
                              ))
                            ) : (
                              // Status Tab - KPI Matrix per municipality
                              (() => {
                                const DAILY_MIN = 14;
                                const WEEKLY_MIN = DAILY_MIN * 7; // 98
                                const brgy = barangayCounts[item.municipality] || 0;
                                const daysToComplete = daysToCompleteCM[item.municipality] || 1;
                                const frequencyPerWeek = weeklyVisitFrequency[item.municipality] || 1;
                                const totalDays = selectedDates.length;

                                // Calculate weekly data for each of the 4 weeks
                                const weeklyActual = [];
                                const weeklyAttended = [];

                                // Get Action Taken counts from Command Center data for this municipality
                                const municipalityActionCounts = commandCenterActionData[item.municipality] || [0, 0, 0, 0];

                                // Debug logging for Action Taken integration
                                if (municipalityActionCounts.some(count => count > 0)) {
                                  ipatrollerLog(`📊 ${item.municipality}: Using Action Taken counts:`, municipalityActionCounts);
                                }

                                for (let week = 0; week < 4; week++) {
                                  const weekStart = week * 7;
                                  const weekEnd = Math.min(weekStart + 7, totalDays);

                                  if (weekStart < totalDays) {
                                    const weekData = item.data.slice(weekStart, weekEnd);
                                    const weekSum = weekData.reduce((sum, v) => sum + (v || 0), 0);
                                    weeklyActual.push(weekSum);
                                    // Use Action Taken count from Command Center data
                                    weeklyAttended.push(municipalityActionCounts[week] || 0);
                                  } else {
                                    weeklyActual.push(0);
                                    weeklyAttended.push(0);
                                  }
                                }

                                // Calculate efficiency for each week: (No. of Report Attended / Minimum Number of Reports) × 100
                                const weeklyEfficiency = weeklyAttended.map(attended =>
                                  Math.floor((attended / WEEKLY_MIN) * 100)
                                );

                                // Calculate overall percentage based on the efficiency formula:
                                // Overall % = (Total Attended / Total Minimum) * 100
                                // Total Attended = sum of all weeks attended
                                // Total Minimum = WEEKLY_MIN * 4 weeks
                                // Cap at 100% maximum
                                const totalAttended = weeklyAttended.reduce((sum, attended) => sum + attended, 0);
                                const totalMinimum = WEEKLY_MIN * 4; // 4 weeks
                                const overallPercentage = Math.min(Math.floor((totalAttended / totalMinimum) * 100), 100);
                                return (
                                  <>
                                    <TableCell className="pl-5 text-center text-slate-500 tabular-nums">{idx + 1}</TableCell>
                                    <TableCell>
                                      <div className="flex items-center gap-3">
                                        <MapPin className="size-4 shrink-0 text-slate-400" />
                                        <div>
                                          <span className="font-medium text-slate-900">{item.municipality}</span>
                                          <div className="text-xs text-muted-foreground">{item.district}</div>
                                        </div>
                                      </div>
                                    </TableCell>
                                    <TableCell className="text-center tabular-nums">{brgy}</TableCell>
                                    <TableCell className="text-center tabular-nums">{DAILY_MIN}</TableCell>
                                    <TableCell className="text-center tabular-nums">7</TableCell>
                                    <TableCell className="text-center tabular-nums">{daysToComplete}</TableCell>
                                    <TableCell className="text-center tabular-nums">{frequencyPerWeek}</TableCell>
                                    <TableCell className="text-center tabular-nums">{WEEKLY_MIN}</TableCell>
                                    {/* Actual No. of report / week - Week 1-4 */}
                                    {weeklyActual.map((value, weekIndex) => (
                                      <TableCell key={`actual-${weekIndex}`} className={cn("text-center font-semibold text-blue-600 tabular-nums", weekIndex === 0 && "border-l")}>
                                        {value}
                                      </TableCell>
                                    ))}
                                    {/* No. of report attended / week - Week 1-4 */}
                                    {weeklyAttended.map((value, weekIndex) => (
                                      <TableCell key={`attended-${weekIndex}`} className={cn("text-center font-semibold text-slate-900 tabular-nums", weekIndex === 0 && "border-l")}>
                                        {value}
                                        {value > 0 && (
                                          <div className="mt-1 flex justify-center text-emerald-600" title="Data from Command Center Action Taken">
                                            <CheckCircle2 className="size-3.5" />
                                          </div>
                                        )}
                                      </TableCell>
                                    ))}
                                    {/* % of Efficiency / week - Week 1-4 */}
                                    {weeklyEfficiency.map((efficiency, weekIndex) => (
                                      <TableCell key={`efficiency-${weekIndex}`} className={cn("text-center font-semibold text-slate-700 tabular-nums", weekIndex === 0 && "border-l")}>
                                        {efficiency}%
                                      </TableCell>
                                    ))}
                                    {/* Overall Average */}
                                    <TableCell className="border-l pr-5 text-center font-semibold text-emerald-600 tabular-nums">{overallPercentage}%</TableCell>
                                  </>
                                );
                              })()
                            )}
                          </TableRow>
                        ))}
                    </React.Fragment>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </PageBody>

        {/* Daily Counts Export Modal */}
        <Dialog
          open={showDailyCountsExportModal}
          onOpenChange={(open) => {
            if (!open && !isExportingDailyCounts) setShowDailyCountsExportModal(false);
          }}
        >
          <DialogContent className="sm:max-w-md lg:max-w-md">
            <DialogHeader>
              <div className="flex items-center gap-3">
                <IconTile icon={FileSpreadsheet} tone="emerald" />
                <div className="text-left">
                  <DialogTitle>Export daily counts</DialogTitle>
                  <DialogDescription>Select month and year to export</DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="daily-counts-export-month">Month</Label>
                <SimpleSelect
                  id="daily-counts-export-month"
                  value={dailyCountsExportMonth}
                  onChange={setDailyCountsExportMonth}
                  options={MONTH_OPTIONS}
                  disabled={isExportingDailyCounts}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="daily-counts-export-year">Year</Label>
                <SimpleSelect
                  id="daily-counts-export-year"
                  value={dailyCountsExportYear}
                  onChange={setDailyCountsExportYear}
                  options={buildYearOptions(YEAR_OPTIONS_START, YEAR_OPTIONS_END)}
                  disabled={isExportingDailyCounts}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                onClick={() => setShowDailyCountsExportModal(false)}
                variant="outline"
                disabled={isExportingDailyCounts}
              >
                Close
              </Button>
              <Button
                onClick={() => exportDailyCountsToExcel(dailyCountsExportMonth, dailyCountsExportYear)}
                disabled={isExportingDailyCounts}
              >
                {isExportingDailyCounts ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Exporting...
                  </>
                ) : (
                  <>
                    <Download />
                    Export
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Print Preview Modal */}
        <Dialog
          open={Boolean(showPrintPreview && previewData)}
          onOpenChange={(open) => {
            if (!open) {
              setShowPrintPreview(false);
              setPreviewData(null);
            }
          }}
        >
          {previewData && (
            <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl lg:max-w-4xl">
              {/* Modal Header */}
              <DialogHeader className="border-b p-5 pr-14">
                <div className="flex items-center gap-3">
                  <IconTile icon={Eye} tone="blue" />
                  <div className="text-left">
                    <DialogTitle>Monthly report preview</DialogTitle>
                    <DialogDescription>Review before printing or downloading</DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              {/* Modal Content - Print Preview */}
              <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50 p-4 sm:p-6">
                <div className="space-y-6 rounded-xl border bg-white p-5 shadow-card sm:p-8">
                  {/* Report Header */}
                  <div className="text-center">
                    <h2 className="mb-2 text-xl font-bold text-slate-900 sm:text-2xl">{previewData.title}</h2>
                    <div className="space-y-1 text-sm text-muted-foreground">
                      <p>Generated: {previewData.generatedDate}</p>
                      <p>Month: {previewData.month} {previewData.year}</p>
                      <p>Report Period: {previewData.reportPeriod}</p>
                      <p className="font-semibold text-primary">{previewData.dataSource}</p>
                      <p>Data Completeness: {previewData.dataCompleteness}% ({previewData.daysWithData} of {previewData.totalPossibleDays} possible days)</p>
                    </div>
                  </div>

                  {/* District Summary */}
                  {previewData.districtSummary.length > 0 && (
                    <div>
                      <h3 className="mb-3 text-sm font-semibold text-slate-900">District summary</h3>
                      <div className="overflow-hidden rounded-xl border">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>District</TableHead>
                              <TableHead className="text-center">Municipalities</TableHead>
                              <TableHead className="text-center">Total Patrols</TableHead>
                              <TableHead className="text-center">Active Days</TableHead>
                              <TableHead className="text-center">Inactive Days</TableHead>
                              <TableHead className="text-center">Avg Active %</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {previewData.districtSummary.map((district, index) => (
                              <TableRow key={index}>
                                <TableCell className="font-medium text-slate-900">{district.district}</TableCell>
                                <TableCell className="text-center tabular-nums">{district.municipalityCount}</TableCell>
                                <TableCell className="text-center tabular-nums">{district.totalPatrols.toLocaleString()}</TableCell>
                                <TableCell className="text-center font-semibold text-emerald-600 tabular-nums">{district.totalActive}</TableCell>
                                <TableCell className="text-center font-semibold text-rose-600 tabular-nums">{district.totalInactive}</TableCell>
                                <TableCell className="text-center font-semibold text-slate-900 tabular-nums">{district.avgActivePercentage}%</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </div>
                  )}

                  {/* Overall Summary Statistics */}
                  <div className="border-t pt-6">
                    <h3 className="mb-3 text-sm font-semibold text-slate-900">Overall summary statistics</h3>
                    <div className="grid grid-cols-1 gap-x-8 gap-y-2 text-sm md:grid-cols-2">
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Total Patrols:</span>
                          <span className="font-semibold text-slate-900 tabular-nums">{previewData.overallSummary.totalPatrols.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Total Active Days:</span>
                          <span className="font-semibold text-emerald-600 tabular-nums">{previewData.overallSummary.totalActive.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Total Inactive Days:</span>
                          <span className="font-semibold text-rose-600 tabular-nums">{previewData.overallSummary.totalInactive.toLocaleString()}</span>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Average Active Percentage:</span>
                          <span className="font-semibold text-slate-900 tabular-nums">{previewData.overallSummary.avgActivePercentage}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Total Municipalities:</span>
                          <span className="font-semibold text-slate-900 tabular-nums">{previewData.overallSummary.municipalityCount}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <DialogFooter className="border-t bg-slate-50 p-4">
                <Button
                  onClick={() => {
                    setShowPrintPreview(false);
                    setPreviewData(null);
                  }}
                  variant="outline"
                >
                  Close
                </Button>
                <Button
                  onClick={() => {
                    setShowPrintPreview(false);
                    setPreviewData(null);
                    generateMonthlySummaryReport();
                  }}
                >
                  <FileText />
                  Download PDF
                </Button>
              </DialogFooter>
            </DialogContent>
          )}
        </Dialog>

        {/* PDF Preview Modal */}
        <Dialog
          open={showPdfPreview}
          onOpenChange={(open) => {
            if (!open) setShowPdfPreview(false);
          }}
        >
          <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl lg:max-w-4xl">
            {/* Modal Header */}
            <DialogHeader className="border-b p-5 pr-14">
              <div className="flex items-center gap-3">
                <IconTile icon={FileText} tone="blue" />
                <div className="text-left">
                  <DialogTitle>Daily summary report</DialogTitle>
                  <DialogDescription>
                    {selectedDates[selectedDayIndex]?.fullDate}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            {/* Preview Content */}
            <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50 p-4 sm:p-6">
              <div className="mx-auto max-w-3xl space-y-6 rounded-xl border bg-white p-5 shadow-card sm:p-8">
                {/* Report Header */}
                <div className="border-b pb-6 text-center">
                  <h2 className="mb-2 text-xl font-bold text-slate-900 sm:text-2xl">Daily Patrol Summary Report</h2>
                  <p className="text-sm text-muted-foreground">Date: {selectedDates[selectedDayIndex]?.fullDate}</p>
                  <p className="mt-1 text-xs text-muted-foreground">Generated: {new Date().toLocaleString()}</p>
                </div>

                {/* Report Content */}
                <div className="space-y-6">
                  {Object.entries(getDailySummaryData(selectedDayIndex)).map(([district, municipalities]) => (
                    <div key={district} className="overflow-hidden rounded-xl border">
                      <div className="border-b bg-slate-50 px-4 py-3">
                        <h3 className="text-sm font-semibold text-slate-900">{district}</h3>
                      </div>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Municipality</TableHead>
                            <TableHead className="text-center">Daily Count</TableHead>
                            <TableHead className="text-center">Status</TableHead>
                            <TableHead className="text-center">Progress</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {municipalities.map((data) => (
                            <TableRow key={data.municipality}>
                              <TableCell className="font-medium text-slate-900">{data.municipality}</TableCell>
                              <TableCell className="text-center font-medium text-slate-900 tabular-nums">{data.dailyCount}</TableCell>
                              <TableCell className="text-center">
                                <ToneBadge tone={data.isActive ? 'emerald' : 'rose'}>
                                  {data.isActive ? 'Active' : 'Inactive'}
                                </ToneBadge>
                              </TableCell>
                              <TableCell>
                                <div className="flex min-w-[140px] items-center gap-2">
                                  <Progress
                                    value={data.percentage}
                                    className="flex-1"
                                    indicatorClassName={data.isActive ? 'bg-emerald-500' :
                                      data.percentage >= 50 ? 'bg-amber-500' :
                                        'bg-rose-500'}
                                  />
                                  <span className="w-10 text-right text-xs font-semibold text-slate-700 tabular-nums">{data.percentage}%</span>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <DialogFooter className="border-t bg-slate-50 p-4">
              <Button
                onClick={() => setShowPdfPreview(false)}
                variant="outline"
              >
                Close
              </Button>
              <Button
                onClick={async () => {
                  setIsGeneratingPdf(true);
                  try {
                    const doc = new jsPDF();
                    const pageWidth = doc.internal.pageSize.width;
                    const pageHeight = doc.internal.pageSize.height;
                    const summaryData = getDailySummaryData(selectedDayIndex);

                    // Simple header
                    doc.setFontSize(18);
                    doc.setFont('helvetica', 'bold');
                    doc.setTextColor(0, 0, 0);
                    doc.text('Daily Patrol Summary', 20, 30);

                    doc.setFontSize(12);
                    doc.setFont('helvetica', 'normal');
                    doc.text(`Date: ${selectedDates[selectedDayIndex]?.fullDate}`, 20, 40);

                    // Simple table
                    const allMunicipalities = Object.values(summaryData).flat();
                    const tableData = allMunicipalities.map(data => [
                      data.municipality,
                      data.dailyCount.toString(),
                      { content: data.isActive ? 'Active' : 'Inactive', styles: { textColor: data.isActive ? [34, 197, 94] : [239, 68, 68] } },
                      `${data.percentage}%`
                    ]);

                    // Calculate table width and center it
                    const tableWidth = 60 + 30 + 30 + 30; // Sum of column widths
                    const leftMargin = (pageWidth - tableWidth) / 2;

                    autoTable(doc, {
                      head: [['Municipality', 'Patrols', 'Status', 'Percentage']],
                      body: tableData,
                      startY: 50,
                      margin: { left: leftMargin, right: leftMargin },
                      styles: {
                        fontSize: 9,
                        cellPadding: 4,
                        halign: 'center'
                      },
                      headStyles: {
                        fillColor: [59, 130, 246],
                        textColor: [255, 255, 255],
                        fontStyle: 'bold'
                      },
                      columnStyles: {
                        0: { cellWidth: 60 },
                        1: { cellWidth: 30 },
                        2: { cellWidth: 30 },
                        3: { cellWidth: 30 }
                      }
                    });

                    // Save PDF
                    const fileName = `daily-summary-${selectedDates[selectedDayIndex]?.fullDate.replace(/,/g, '').replace(/ /g, '-')}.pdf`;
                    doc.save(fileName);

                    toast.success('PDF Generated Successfully', {
                      description: `Saved as ${fileName}`,
                      duration: 3000
                    });
                    showSuccess('PDF Generated Successfully!');
                  } catch (error) {
                    ipatrollerLog('Error generating PDF:', error, 'error');
                    toast.error('Failed to generate PDF', {
                      description: error.message,
                      duration: 3000
                    });
                    showError('Failed to generate PDF');
                  } finally {
                    setIsGeneratingPdf(false);
                    setShowPdfPreview(false);
                  }
                }}
                disabled={isGeneratingPdf}
              >
                {isGeneratingPdf ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Download />
                    Download PDF
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>


        {/* Removed custom modal in favor of Sonner toast */}

        {/* Top Performers Modal */}
        <Dialog
          open={showTopPerformersModal}
          onOpenChange={(open) => {
            if (!open) setShowTopPerformersModal(false);
          }}
        >
          <DialogContent className="flex max-h-[95vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-7xl lg:max-w-7xl">
            {/* Header */}
            <DialogHeader className="border-b p-5 pr-14">
              <div className="flex items-start gap-3">
                <IconTile icon={Target} tone="blue" />
                <div className="min-w-0 text-left">
                  <DialogTitle className="text-xl">Top performers ranking</DialogTitle>
                  <DialogDescription className="mt-1">
                    Top 12 performing municipalities based on patrol data for {new Date(selectedTopPerformersYear, selectedTopPerformersMonth).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                  </DialogDescription>
                  <Dot tone="emerald" className="mt-2 text-xs font-medium text-muted-foreground">
                    Performance analytics active
                  </Dot>
                </div>
              </div>
            </DialogHeader>

            {/* Filters & actions */}
            <div className="flex flex-col gap-3 border-b bg-slate-50/60 px-5 py-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                {/* Month Selector */}
                <div className="flex items-center gap-2">
                  <Label htmlFor="top-performers-month" className="w-12 shrink-0 text-muted-foreground sm:w-auto">Month</Label>
                  <SimpleSelect
                    id="top-performers-month"
                    value={selectedTopPerformersMonth}
                    onChange={setSelectedTopPerformersMonth}
                    options={MONTH_OPTIONS}
                    className="w-full sm:w-36"
                  />
                </div>
                {/* Year Selector */}
                <div className="flex items-center gap-2">
                  <Label htmlFor="top-performers-year" className="w-12 shrink-0 text-muted-foreground sm:w-auto">Year</Label>
                  <SimpleSelect
                    id="top-performers-year"
                    value={selectedTopPerformersYear}
                    onChange={setSelectedTopPerformersYear}
                    options={TOP_PERFORMERS_YEAR_OPTIONS}
                    className="w-full sm:w-24"
                  />
                </div>
                {/* Signature Toggle */}
                <label className="flex cursor-pointer items-center gap-2 sm:border-l sm:pl-3">
                  <span className="relative inline-flex">
                    <input
                      type="checkbox"
                      className="peer sr-only"
                      checked={showTopPerformersSignatures}
                      onChange={(e) => setShowTopPerformersSignatures(e.target.checked)}
                    />
                    <span className={cn("block h-5 w-9 rounded-full transition-colors peer-focus-visible:ring-4 peer-focus-visible:ring-ring/20", showTopPerformersSignatures ? 'bg-primary' : 'bg-slate-300')}></span>
                    <span className={cn("absolute left-0.5 top-0.5 size-4 rounded-full bg-white shadow-sm transition-transform", showTopPerformersSignatures && 'translate-x-4')}></span>
                  </span>
                  <span className="text-sm font-medium text-slate-700">Include signatures</span>
                </label>
              </div>
              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  onClick={generateTopPerformersPDF}
                  disabled={loadingTopPerformers || !getTopPerformers().length || isGeneratingImage}
                  size="sm"
                >
                  <FileText />
                  Generate PDF
                </Button>
                <Button
                  onClick={() => setShowImageFormatModal(true)}
                  disabled={loadingTopPerformers || !getTopPerformers().length || isGeneratingImage}
                  variant="outline"
                  size="sm"
                >
                  {isGeneratingImage ? (
                    <Loader2 className="animate-spin" />
                  ) : (
                    <ImageIcon />
                  )}
                  Export Image
                </Button>
                <Button
                  onClick={() => setShowTopPerformersModal(false)}
                  variant="ghost"
                  size="sm"
                >
                  Close
                </Button>
              </div>
            </div>

            {/* Content */}
            <div className="min-h-0 flex-1 overflow-y-auto bg-canvas p-4 sm:p-6">
              {/* Top Performers Description */}
              <Card className="mb-6 gap-0 py-0">
                <CardContent className="p-5">
                  <SectionTitle icon={Info} tone="blue" title="How top performers ranking works" />
                  <div className="mt-4 grid grid-cols-1 gap-4 text-sm text-slate-600 md:grid-cols-2">
                    <div className="space-y-2">
                      <p><strong className="font-semibold text-slate-900">Ranking Criteria:</strong> {selectedTopPerformersMonth >= 2 && selectedTopPerformersMonth <= 9
                        ? 'March-October: Ranked by total patrols first, then active days, then performance %'
                        : 'Other months: Ranked by weighted performance % first, then active days, then total patrols'
                      }</p>
                      <p><strong className="font-semibold text-slate-900">Active Days:</strong> Days with 14 or more patrols (from Daily Counts tab)</p>
                      <p><strong className="font-semibold text-slate-900">Total Patrols:</strong> Sum of Week 1-4 actual reports (from Criteria tab)</p>
                    </div>
                    <div className="space-y-2">
                      <p><strong className="font-semibold text-slate-900">Performance % (Jan 2026+):</strong> Average action efficiency from Criteria tab weekly reports</p>
                      <p><strong className="font-semibold text-slate-900">Status Levels:</strong> Outstanding (≥90%), Very Satisfactory (75–89%), Satisfactory (60–74%), Good (50–59%), Needs Improvement (&lt;50%)</p>
                      <p><strong className="font-semibold text-slate-900">Top 12 Display:</strong> Shows the best performing municipalities for the selected month</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {loadingTopPerformers ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Loader2 className="mb-4 size-10 animate-spin text-primary" />
                  <p className="text-sm font-semibold text-slate-700">Loading performance data...</p>
                  <p className="text-xs text-muted-foreground">Fetching data for {new Date(selectedTopPerformersYear, selectedTopPerformersMonth).toLocaleDateString("en-US", { month: "long", year: "numeric" })}</p>
                </div>
              ) : (!filteredTopPerformersData || filteredTopPerformersData.length === 0) ? (
                <Card className="gap-0 border-dashed py-0">
                  <EmptyState
                    icon={AlertTriangle}
                    title="No data available"
                    description={`There is no performance data available for ${new Date(selectedTopPerformersYear, selectedTopPerformersMonth).toLocaleDateString("en-US", { month: "long", year: "numeric" })}.`}
                  />
                </Card>
              ) : getTopPerformers().length > 0 ? (
                <div className="space-y-6">
                  {/* Summary Stats Cards */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                      label="Most Active"
                      value={getTopPerformers()[0]?.activeDays || 0}
                      icon={Trophy}
                      tone="emerald"
                    />
                    <StatCard
                      label="Total Patrols"
                      value={getTopPerformers().reduce((sum, p) => sum + p.totalPatrols, 0)}
                      icon={Activity}
                      tone="blue"
                    />
                    <StatCard
                      label="Avg Performance"
                      value={`${Math.round(getTopPerformers().reduce((sum, p) => sum + p.activePercentage, 0) / Math.max(getTopPerformers().length, 1))}%`}
                      icon={TrendingUp}
                      tone="violet"
                    />
                    <StatCard
                      label="Top Municipality"
                      value={<span className="block truncate text-lg sm:text-xl">{getTopPerformers()[0]?.municipality || 'N/A'}</span>}
                      icon={Building2}
                      tone="amber"
                    />
                  </div>

                  {/* Top Performers Table */}
                      <Card id="top-performers-table-preview" className="backdrop-blur-sm border-0 shadow-lg bg-white/80">
                        <CardHeader>
                          <CardTitle className="text-lg font-semibold transition-colors duration-300 text-gray-900 flex items-center gap-2">
                            <Trophy className="w-5 h-5 text-yellow-500" />
                            Top 12 Performers Ranking for {new Date(selectedTopPerformersYear, selectedTopPerformersMonth).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="top-performers-table-container overflow-x-auto">
                            <table className="top-performers-table min-w-full">
                              <thead>
                                <tr className="border-b transition-all duration-300 border-gray-200 bg-gray-50">
                                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider transition-colors duration-300 text-gray-700">
                                    Rank
                                  </th>
                                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider transition-colors duration-300 text-gray-700">
                                    Municipality
                                  </th>
                                  <th className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-wider transition-colors duration-300 text-gray-700">
                                    District
                                  </th>
                                  <th className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-wider transition-colors duration-300 text-gray-700">
                                    Active Days
                                  </th>
                                  <th className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-wider transition-colors duration-300 text-gray-700">
                                    Total Patrols
                                  </th>
                                  <th className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-wider transition-colors duration-300 text-gray-700">
                                    Overall Action Taken
                                  </th>
                                  <th className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-wider transition-colors duration-300 text-gray-700">
                                    <div className="flex flex-col items-center">
                                      <span>Performance</span>
                                      <span className="text-[9px] font-normal text-gray-400 normal-case mt-0.5">
                                        (Action Efficiency Average)
                                      </span>
                                    </div>
                                  </th>
                                  <th className="status-column px-6 py-4 text-center text-xs font-semibold uppercase tracking-wider transition-colors duration-300 text-gray-700">
                                    Status
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-200">
                                {getTopPerformers().map((performer, index) => {
                                  // activePercentage = Overall % from Criteria tab, capped at 100 for display
                                  // (rawPercentage may exceed 100 but is used for sorting only)
                                  const activePercentage = performer.activePercentage;

                                  const getStatusStyle = () => {
                                    if (activePercentage >= 90) return 'bg-blue-100 text-blue-800 border-blue-200';    // Outstanding (≥90)
                                    if (activePercentage >= 75) return 'bg-emerald-100 text-emerald-800 border-emerald-200'; // Very Satisfactory (75-89)
                                    if (activePercentage >= 60) return 'bg-green-100 text-green-800 border-green-200'; // Satisfactory (60-74)
                                    if (activePercentage >= 50) return 'bg-yellow-100 text-yellow-800 border-yellow-200'; // Good (50-59)
                                    return 'bg-red-100 text-red-800 border-red-200'; // Needs Improvement (<50)
                                  };

                                  const getStatusText = () => {
                                    if (activePercentage >= 90) return 'Outstanding';
                                    if (activePercentage >= 75) return 'Very Satisfactory';
                                    if (activePercentage >= 60) return 'Satisfactory';
                                    if (activePercentage >= 50) return 'Good';
                                    return 'Needs Improvement';
                                  };

                                  return (
                                    <tr key={performer.id} className="transition-colors duration-200 hover:bg-gray-50">
                                      <td className="px-6 py-4">
                                        <div className="flex items-center">
                                          {index < 3 ? (
                                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold ${index === 0 ? 'bg-yellow-500' :
                                              index === 1 ? 'bg-gray-400' :
                                                'bg-orange-500'
                                              }`}>
                                              {index + 1}
                                            </div>
                                          ) : (
                                            <div className="w-8 h-8 rounded-full flex items-center justify-center bg-gray-100 text-gray-700 font-bold">
                                              {index + 1}
                                            </div>
                                          )}
                                        </div>
                                      </td>
                                      <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                          <MapPin className="w-4 h-4 text-gray-600" />
                                          <span className="font-medium transition-colors duration-300 text-gray-900">
                                            {performer.municipality}
                                          </span>
                                        </div>
                                      </td>
                                      <td className="px-6 py-4 text-center">
                                        <Badge className="transition-all duration-300 bg-gray-100 text-gray-800 border-gray-200">
                                          {performer.district}
                                        </Badge>
                                      </td>
                                      <td className="px-6 py-4 text-center">
                                        <span className="text-lg font-semibold transition-colors duration-300 text-emerald-600">
                                          {performer.activeDays}
                                        </span>
                                      </td>
                                      <td className="px-6 py-4 text-center">
                                        <span className="text-lg font-semibold transition-colors duration-300 text-blue-600">
                                          {performer.totalPatrols}
                                        </span>
                                      </td>
                                      <td className="px-6 py-4 text-center">
                                        <span className="text-lg font-semibold transition-colors duration-300 text-emerald-600">
                                          {performer.totalWeeklyAttendance || 0}
                                        </span>
                                      </td>
                                      <td className="px-6 py-4 text-center">
                                        <span className="text-lg font-semibold transition-colors duration-300 text-purple-600">
                                          {activePercentage}%
                                        </span>
                                      </td>
                                      <td className="status-column px-6 py-4 text-center">
                                        <Badge className={`transition-all duration-300 ${getStatusStyle()}`}>
                                          {getStatusText()}
                                        </Badge>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </CardContent>
                      </Card>
                </div>
              ) : (
                <Card className="gap-0 border-dashed py-0">
                  <EmptyState
                    icon={AlertTriangle}
                    title="No performance data"
                    description="No performance data found for the selected period."
                  />
                </Card>
              )}
            </div>

            {/* Date Range PDF Modal - Inside Top Performers Modal */}
            <Dialog
              open={showDateRangeModal}
              onOpenChange={(open) => {
                if (!open) setShowDateRangeModal(false);
              }}
            >
              <DialogContent className="sm:max-w-md lg:max-w-md">
                {console.log('🟢 Date Range Modal is rendering inside Top Performers Modal')}
                {/* Header */}
                <DialogHeader>
                  <div className="flex items-center gap-3">
                    <IconTile icon={Calendar} tone="blue" />
                    <div className="text-left">
                      <DialogTitle>Select date range</DialogTitle>
                      <DialogDescription>Choose the period for your PDF report</DialogDescription>
                    </div>
                  </div>
                </DialogHeader>

                {/* Date Range Selection */}
                <div className="space-y-5">
                  {/* From Date */}
                  <div className="space-y-1.5">
                    <Label>From</Label>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <SimpleSelect
                        ariaLabel="From month"
                        value={pdfFromMonth}
                        onChange={setPdfFromMonth}
                        options={MONTH_OPTIONS}
                      />
                      <SimpleSelect
                        ariaLabel="From year"
                        value={pdfFromYear}
                        onChange={setPdfFromYear}
                        options={buildYearOptions(YEAR_OPTIONS_START, YEAR_OPTIONS_END)}
                      />
                    </div>
                  </div>

                  {/* To Date */}
                  <div className="space-y-1.5">
                    <Label>To</Label>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <SimpleSelect
                        ariaLabel="To month"
                        value={pdfToMonth}
                        onChange={setPdfToMonth}
                        options={MONTH_OPTIONS}
                      />
                      <SimpleSelect
                        ariaLabel="To year"
                        value={pdfToYear}
                        onChange={setPdfToYear}
                        options={buildYearOptions(YEAR_OPTIONS_START, YEAR_OPTIONS_END)}
                      />
                    </div>
                  </div>

                  {/* Date Range Validation */}
                  {(() => {
                    const fromDate = new Date(pdfFromYear, pdfFromMonth);
                    const toDate = new Date(pdfToYear, pdfToMonth);
                    const isInvalidRange = fromDate > toDate;

                    return isInvalidRange && (
                      <div className="rounded-lg border border-rose-200 bg-rose-50 p-3">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="size-4 text-rose-600" />
                          <span className="text-sm font-semibold text-rose-700">Invalid date range</span>
                        </div>
                        <p className="mt-1 text-xs text-rose-600">The "From" date must be earlier than or equal to the "To" date.</p>
                      </div>
                    );
                  })()}
                </div>

                {/* Action Buttons */}
                <DialogFooter className="pt-2">
                  <Button
                    onClick={() => setShowDateRangeModal(false)}
                    variant="outline"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={async () => {
                      setIsGeneratingRangePdf(true);
                      try {
                        await generateRangePDF();
                        setShowDateRangeModal(false);
                      } catch (error) {
                        console.error('Error generating range PDF:', error);
                        toast.error('Failed to generate range PDF', {
                          description: error.message,
                          duration: 3000
                        });
                      } finally {
                        setIsGeneratingRangePdf(false);
                      }
                    }}
                    disabled={(() => {
                      const fromDate = new Date(pdfFromYear, pdfFromMonth);
                      const toDate = new Date(pdfToYear, pdfToMonth);
                      return fromDate > toDate || isGeneratingRangePdf;
                    })()}
                  >
                    {isGeneratingRangePdf ? (
                      <>
                        <Loader2 className="animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <FileText />
                        Generate PDF
                      </>
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            {/* Image Format Selection Modal - Inside Top Performers Modal */}
            <Dialog
              open={showImageFormatModal}
              onOpenChange={(open) => {
                if (!open) setShowImageFormatModal(false);
              }}
            >
              <DialogContent className="sm:max-w-md lg:max-w-md">
                {/* Header */}
                <DialogHeader>
                  <div className="flex items-center gap-3">
                    <IconTile icon={ImageIcon} tone="blue" />
                    <div className="text-left">
                      <DialogTitle>Export image</DialogTitle>
                      <DialogDescription>Choose your preferred image format</DialogDescription>
                    </div>
                  </div>
                </DialogHeader>

                {/* Format Selection */}
                <div className="space-y-3">
                  {/* PNG Option */}
                  <Button
                    variant="outline"
                    onClick={async () => {
                      setShowImageFormatModal(false);
                      await generateTopPerformersImage('png');
                    }}
                    disabled={isGeneratingImage}
                    className="group h-auto w-full justify-between rounded-xl p-4 text-left hover:border-primary/40 hover:bg-blue-50/50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex size-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
                        <ImageIcon className="size-5" />
                      </div>
                      <div className="text-left">
                        <h4 className="text-sm font-semibold text-slate-900">PNG format</h4>
                        <p className="text-xs font-normal text-muted-foreground">High quality with transparency support</p>
                      </div>
                    </div>
                    <ChevronRight className="text-slate-400 group-hover:text-primary" />
                  </Button>

                  {/* JPEG Option */}
                  <Button
                    variant="outline"
                    onClick={async () => {
                      setShowImageFormatModal(false);
                      await generateTopPerformersImage('jpeg');
                    }}
                    disabled={isGeneratingImage}
                    className="group h-auto w-full justify-between rounded-xl p-4 text-left hover:border-primary/40 hover:bg-blue-50/50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex size-11 items-center justify-center rounded-lg bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200">
                        <ImageIcon className="size-5" />
                      </div>
                      <div className="text-left">
                        <h4 className="text-sm font-semibold text-slate-900">JPEG format</h4>
                        <p className="text-xs font-normal text-muted-foreground">Smaller file size, universal compatibility</p>
                      </div>
                    </div>
                    <ChevronRight className="text-slate-400 group-hover:text-primary" />
                  </Button>
                </div>

                {/* Cancel Button */}
                <DialogFooter>
                  <Button
                    onClick={() => setShowImageFormatModal(false)}
                    variant="outline"
                  >
                    Cancel
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </DialogContent>
        </Dialog>
        <NotificationContainer notifications={notifications} onRemove={removeNotification} />
      </div>
    </Layout >
  );
}