import React, { useState, useEffect, useRef } from "react";
import Layout from "../components/Layout";
import { incidentsLog, createSectionGroup, CONSOLE_GROUPS } from '../utils/consoleGrouping';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { PageHeader, PageBody, StatCard, Dot, ToneBadge, SearchInput, SectionTitle, EmptyState } from "../components/app";
import { cn } from "@/lib/utils";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "../components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Badge } from "../components/ui/badge";
import { toast } from "sonner";
import { 
  collection, 
  getDocs, 
  getDoc,
  doc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  addDoc,
  writeBatch,
  query, 
  where, 
  orderBy, 
  limit,
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../lib/firebase';

import * as XLSX from 'xlsx';
import { jsPDF } from "jspdf";
import autoTable from 'jspdf-autotable';
import { 
  Upload, 
  Plus, 
  BarChart3, 
  Trash2, 
  FileText, 
  CheckCircle, 
  Search, 
  Clock, 
  MapPin, 
  User, 
  X,
  AlertTriangle,
  Eye,
  Edit,
  Eraser,
  Download,
  Printer,
  Filter,
  Calendar,
  Building2,
  Users,
  Activity,
  TrendingUp,
  AlertCircle,
  Shield,
  Car,
  Home,
  Briefcase,
  Heart,
  Star,
  Zap,
  Target,
  Flag,
  Bell,
  Settings,
  Database,
  Save,
  RefreshCw,
  MoreHorizontal,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Minus,
  Maximize2,
  Minimize2,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Move,
  Copy,
  Scissors,
  Link,
  Unlink,
  Lock,
  Unlock,
  Key,
  Mail,
  Phone,
  MessageSquare,
  Video,
  Camera,
  Mic,
  Headphones,
  Volume2,
  VolumeX,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Rewind,
  FastForward,
  Shuffle,
  Repeat,
  Volume1,
  Volume,
  Speaker,
  Radio,
  Tv,
  Monitor,
  Smartphone,
  Tablet,
  Laptop,
  Server,
  Mouse,
  Keyboard,
  MonitorSpeaker,
  Headphones as HeadphonesIcon,
  Speaker as SpeakerIcon,
  Radio as RadioIcon,
  Tv as TvIcon,
  Monitor as MonitorIcon,
  Smartphone as SmartphoneIcon,
  Tablet as TabletIcon,
  Laptop as LaptopIcon,
  Server as ServerIcon,
  Mouse as MouseIcon,
  Keyboard as KeyboardIcon,
  MonitorSpeaker as MonitorSpeakerIcon,
  Menu,
  ClipboardPaste,
  History,
  FileSpreadsheet,
  WandSparkles
} from "lucide-react";
import { useAuth } from '../contexts/AuthContext';
import { parseViberReport, detectIncidentType, suggestIncidentType, looksLikeReport } from '../utils/viberReportParser';
import { exportIncidentsByMonth, incidentsForMonth, MONTH_NAMES } from '../utils/incidentExcelExport';
import { Combobox } from '../components/ui/combobox';

// Empty "Add new action report" form
const BLANK_INCIDENT = {
  incidentType: "",
  location: "",
  district: "1ST DISTRICT",
  municipality: "Abucay",
  date: "",
  time: "",
  description: "",
  status: "Active",
  officer: "",
  witnesses: "",
  evidence: "",
  why: "",
  how: "",
  link: "",
  actionType: "",
  actionDescription: "",
  assignedOfficer: "",
  actionDate: "",
  completionDate: "",
  followUpNotes: "",
  priority: "Medium",
};

// Fields marked * in the Add form, in the order they appear
const REQUIRED_ADD_FIELDS = [
  ["incidentType", "Department"],
  ["municipality", "Municipality"],
  ["date", "When"],
  ["location", "Where"],
  ["description", "What"],
  ["officer", "Who"],
  ["actionType", "Action type"],
];
// Enhanced Tailwind utility classes for black and white theme
const enhancedClasses = {
  // Black and white gradient backgrounds
  gradientPrimary: 'bg-gradient-to-br from-black to-gray-800',
  gradientSecondary: 'bg-gradient-to-br from-gray-600 to-gray-800',
  gradientWarning: 'bg-gradient-to-br from-gray-500 to-gray-700',
  // Glass morphism effects
  glassEffect: 'backdrop-blur-md bg-white/10 border border-gray-200',
  glassEffectDark: 'backdrop-blur-md bg-black/10 border border-gray-300',
  // Enhanced shadows
  shadowGlow: 'shadow-lg shadow-blue-500/25',
  shadowGlowGreen: 'shadow-lg shadow-green-500/25',
  // Smooth animations
  hoverScale: 'hover:scale-105 transition-transform duration-300',
  hoverLift: 'hover:-translate-y-1 transition-transform duration-300',
  // Modern borders
  borderGradient: 'border-2 border-transparent bg-gradient-to-r from-blue-500 to-purple-600 bg-clip-border',
};
// Native <select> styled to match the shadcn Input (used where options include an empty value)
const nativeSelectClass = "h-9 w-full appearance-none rounded-lg border border-input bg-white px-3 pr-9 text-sm text-slate-900 shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/20";

// Read-only labelled field used in the incident details dialog
function DetailField({ label, className, children }) {
  return (
    <div className={cn("rounded-xl border bg-slate-50/70 p-4", className)}>
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <div className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-slate-900">{children}</div>
    </div>
  );
}

export default function IncidentsReports({ onLogout, onNavigate, currentPage }) {
  // Opened through "Extra page access" (or a Viewing account): look only — no add, edit, delete or import
  const { isViewOnlyPage } = useAuth();
  const isViewOnly = isViewOnlyPage("incidents");
  const blockViewOnly = () => {
    if (!isViewOnly) return false;
    toast.error("View only: only admins can add, edit or delete incident reports.");
    return true;
  };
  const fileInputRef = useRef(null);
  const parseIncidentDate = (rawDate) => {
    if (!rawDate) return null;

    if (rawDate instanceof Date) {
      return Number.isNaN(rawDate.getTime()) ? null : rawDate;
    }

    if (typeof rawDate === 'object') {
      if (typeof rawDate.toDate === 'function') {
        const d = rawDate.toDate();
        return d instanceof Date && !Number.isNaN(d.getTime()) ? d : null;
      }

      if (typeof rawDate.seconds === 'number') {
        const d = new Date(rawDate.seconds * 1000);
        return Number.isNaN(d.getTime()) ? null : d;
      }
    }

    if (typeof rawDate === 'string') {
      const s = rawDate.trim();
      if (!s) return null;

      // Try direct parsing first
      const direct = new Date(s);
      if (!Number.isNaN(direct.getTime())) return direct;

      // Enhanced pattern matching for descriptive text with dates
      
      // Pattern 1: "May 31, 2026" format within text (most common in your example)
      const monthDayYear = s.match(/(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),?\s+(\d{4})/i);
      if (monthDayYear) {
        const d = new Date(`${monthDayYear[1]} ${monthDayYear[2]}, ${monthDayYear[3]}`);
        if (!Number.isNaN(d.getTime())) return d;
      }

      // Pattern 2: "31 May 2026" format within text
      const dayMonthYear = s.match(/(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})/i);
      if (dayMonthYear) {
        const d = new Date(`${dayMonthYear[2]} ${dayMonthYear[1]}, ${dayMonthYear[3]}`);
        if (!Number.isNaN(d.getTime())) return d;
      }

      // Pattern 3: ISO-like format "2026-05-31"
      const isoLike = s.match(/(\d{4})-(\d{2})-(\d{2})/);
      if (isoLike) {
        const d = new Date(`${isoLike[1]}-${isoLike[2]}-${isoLike[3]}T00:00:00`);
        if (!Number.isNaN(d.getTime())) return d;
      }

      // Pattern 4: MM/DD/YYYY format (fixed bug)
      const mdy = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
      if (mdy) {
        const month = parseInt(mdy[1], 10) - 1;
        const day = parseInt(mdy[2], 10);
        const year = parseInt(mdy[3], 10); // Fixed: was dmy[3]
        const d = new Date(year, month, day);
        if (!Number.isNaN(d.getTime())) return d;
      }

      // Pattern 5: DD-MM-YYYY format
      const dmy = s.match(/(\d{1,2})-(\d{1,2})-(\d{4})/);
      if (dmy) {
        const day = parseInt(dmy[1], 10);
        const month = parseInt(dmy[2], 10) - 1;
        const year = parseInt(dmy[3], 10);
        const d = new Date(year, month, day);
        if (!Number.isNaN(d.getTime())) return d;
      }

      // Pattern 6: "January 2024" format (month and year only)
      const monthYear = s.match(/(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})/i);
      if (monthYear) {
        const d = new Date(`${monthYear[1]} 1, ${monthYear[2]}`);
        if (!Number.isNaN(d.getTime())) return d;
      }
    }

    return null;
  };
  // Function to automatically identify incident type from description
  const identifyIncidentType = (description) => {
    if (!description) return "Other";
    const desc = description.toLowerCase();
    // Traffic-related incidents
    if (desc.includes('speeding') || desc.includes('traffic violation') || desc.includes('traffic ticket') || desc.includes('traffic')) {
      return "Traffic Violation";
    }
    if (desc.includes('traffic accident') || desc.includes('car crash') || desc.includes('vehicle collision') || desc.includes('accident')) {
      if (desc.includes('injury') || desc.includes('hurt') || desc.includes('wounded')) {
        return "Traffic Accident with Injury";
      }
      if (desc.includes('death') || desc.includes('fatal') || desc.includes('killed')) {
        return "Traffic Accident with Death";
      }
      if (desc.includes('property damage') || desc.includes('damage to property')) {
        return "Traffic Accident with Property Damage";
      }
      return "Traffic Accident";
    }
    // Public safety incidents
    if (desc.includes('public disturbance') || desc.includes('disturbance') || desc.includes('commotion')) {
      return "Public Disturbance";
    }
    if (desc.includes('noise complaint') || desc.includes('noise') || desc.includes('loud')) {
      return "Noise Complaint";
    }
    if (desc.includes('suspicious') || desc.includes('suspicious activity') || desc.includes('loitering')) {
      return "Suspicious Activity";
    }
    // Property crimes
    if (desc.includes('theft') || desc.includes('stolen') || desc.includes('shoplifting') || desc.includes('nakaw')) {
      return "Theft";
    }
    if (desc.includes('vandalism') || desc.includes('graffiti') || desc.includes('property damage')) {
      return "Vandalism";
    }
    if (desc.includes('property damage') || desc.includes('damage to')) {
      return "Property Damage";
    }
    // Violent crimes
    if (desc.includes('assault') || desc.includes('attack') || desc.includes('physical altercation') || desc.includes('physical injury')) {
      return "Assault";
    }
    if (desc.includes('domestic violence') || desc.includes('domestic abuse')) {
      return "Domestic Violence";
    }
    if (desc.includes('harassment') || desc.includes('harassing')) {
      return "Harassment";
    }
    // Drug-related
    if (desc.includes('drug') || desc.includes('illegal drugs') || desc.includes('substance') || desc.includes('shabu') || desc.includes('marijuana')) {
      return "Drug-related";
    }
    if (desc.includes('illegal drugs') || desc.includes('drug trafficking')) {
      return "Illegal Drugs";
    }
    // Financial crimes
    if (desc.includes('fraud') || desc.includes('credit card fraud') || desc.includes('scam')) {
      return "Fraud";
    }
    if (desc.includes('bribery') || desc.includes('bribe')) {
      return "Bribery";
    }
    if (desc.includes('extortion') || desc.includes('blackmail')) {
      return "Extortion";
    }
    // Vehicle crimes
    if (desc.includes('car theft') || desc.includes('vehicle stolen')) {
      return "Car Theft";
    }
    if (desc.includes('carnapping') || desc.includes('carjacking')) {
      return "Carnapping";
    }
    if (desc.includes('carjacking')) {
      return "Carjacking";
    }
    // Serious crimes
    if (desc.includes('robbery') || desc.includes('armed robbery') || desc.includes('holdap')) {
      return "Robbery";
    }
    if (desc.includes('kidnapping') || desc.includes('abduction')) {
      return "Kidnapping";
    }
    if (desc.includes('rape') || desc.includes('sexual assault')) {
      return "Rape";
    }
    if (desc.includes('murder') || desc.includes('homicide') || desc.includes('killing')) {
      return "Murder";
    }
    if (desc.includes('suicide')) {
      return "Suicide";
    }
    // Other crimes
    if (desc.includes('illegal gambling') || desc.includes('gambling') || desc.includes('sabong')) {
      return "Illegal Gambling";
    }
    if (desc.includes('illegal firearms') || desc.includes('illegal gun') || desc.includes('firearm')) {
      return "Illegal Firearms";
    }
    if (desc.includes('trespassing') || desc.includes('trespass')) {
      return "Trespassing";
    }
    if (desc.includes('migrant workers') || desc.includes('overseas filipino')) {
      return "Migrant Workers and Overseas Filipino";
    }
    // Police operations
    if (desc.includes('police operation') || desc.includes('buy bust') || desc.includes('buy-bust') || desc.includes('operation')) {
      return "Police Operation";
    }
    // Warrant arrests
    if (desc.includes('warrant') || desc.includes('arrest')) {
      return "Warrant Arrest";
    }
    return "Other";
  };
  // Function to detect municipalities from location text
  const detectMunicipalitiesFromLocation = (locationText, municipalityList) => {
    if (!locationText) return [];
    const detected = [];
    municipalityList.forEach(municipality => {
      // More flexible detection - check for any word match
      const locationLower = locationText.toLowerCase();
      const municipalityLower = municipality.toLowerCase();
      // Split municipality name into words for partial matching
      const municipalityWords = municipalityLower.split(' ').filter(word => word.length > 0);
      // Check if any word from municipality name is found in location
      const found = municipalityWords.some(word => {
        // Skip very short words (less than 3 characters) to avoid false matches
        if (word.length < 3) return false;
        // More flexible matching patterns for real data
        const patterns = [
          word,
          word + ',',
          word + ' ',
          ' ' + word,
          word + '.',
          word + '-',
          word + '_',
          word + ' city',
          word + ' district',
          word + ' jail',
          word + ' dormitory',
          word + ', bataan',
          word + ', Bataan',
          word + ' bataan',
          word + ' Bataan'
        ];
        return patterns.some(pattern => locationLower.includes(pattern));
      });
      if (found) {
        detected.push(municipality);
      }
    });
    return detected;
  };
  // Incident types for dropdown
  const incidentTypes = [
    "Traffic Violation",
    "Traffic Accident",
    "Traffic Accident with Injury",
    "Traffic Accident with Death",
    "Traffic Accident with Property Damage",
    "Traffic Accident with Personal Injury",
    "Traffic Accident with Property Damage",
    "Public Disturbance",
    "Suspicious Activity",
    "Theft",
    "Assault",
    "Vandalism",
    "Drug-related",
    "Domestic Violence",
    "Fraud",
    "Property Damage",
    "Noise Complaint",
    "Trespassing",
    "Bribery",
    "Extortion",
    "Kidnapping",
    "Rape",
    "Robbery",
    "Murder",
    "Suicide",
    "Homicide",
    "Harassment",
    "Migrant Workers and Overseas Filipino",
    "Illegal Drugs",
    "Illegal Gambling",
    "Illegal Firearms",
    "Carnapping",
    "Car Theft",
    "Carjacking",
    "Other"
  ];
  // Districts for selection
  const districts = [
    "1ST DISTRICT",
    "2ND DISTRICT", 
    "3RD DISTRICT"
  ];
  // Municipalities grouped by district
  const municipalitiesByDistrict = {
    "1ST DISTRICT": ["Abucay", "Orani", "Samal", "Hermosa"],
    "2ND DISTRICT": ["Balanga City", "Pilar", "Orion", "Limay"],
    "3RD DISTRICT": ["Bagac", "Dinalupihan", "Mariveles", "Morong"]
  };
  // All municipalities for selection (flattened)
  const municipalities = [
    "Abucay", "Orani", "Samal", "Hermosa", // 1ST DISTRICT
    "Balanga City", "Pilar", "Orion", "Limay", // 2ND DISTRICT
    "Bagac", "Dinalupihan", "Mariveles", "Morong" // 3RD DISTRICT
  ];

  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [firestoreStatus, setFirestoreStatus] = useState('connecting');
  const [showAddModal, setShowAddModal] = useState(false);
  // Monthly Excel export (one sheet per month)
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportYear, setExportYear] = useState(String(new Date().getFullYear()));
  const [exportMonths, setExportMonths] = useState([]);
  const [exporting, setExporting] = useState(false);
  // Paste-from-Viber helper for the Add Incident form
  const [viberText, setViberText] = useState("");
  const [viberFilled, setViberFilled] = useState(null); // { labels: string[], unlabeled: boolean, muniGuessed: boolean }
  // true after a paste or a Save attempt → empty required fields are highlighted
  const [addAttempted, setAddAttempted] = useState(false);
  // true while Department was filled automatically (auto-detect / Viber paste), false once the user picks or types one
  const deptAutoRef = useRef(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [viewingIncident, setViewingIncident] = useState(null);
  const [editingIncident, setEditingIncident] = useState(null);
  const [deletingIncident, setDeletingIncident] = useState(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterDistrict, setFilterDistrict] = useState("all");
  const [filterMunicipality, setFilterMunicipality] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMonth, setSelectedMonth] = useState(new Date().toLocaleString('en-US', { month: 'long' }));
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [showClearIncidentsModal, setShowClearIncidentsModal] = useState(false);
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false);
  const [clearScope, setClearScope] = useState("month_year");
  const [clearTargetMonth, setClearTargetMonth] = useState(new Date().toLocaleString('en-US', { month: 'long' }));
  const [clearTargetYear, setClearTargetYear] = useState(new Date().getFullYear().toString());
  
  // Pagination state
  const [paginationPage, setPaginationPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  // PDF Edit Interface State
  const [showPdfEditModal, setShowPdfEditModal] = useState(false);
  const [showPdfPreviewModal, setShowPdfPreviewModal] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfReportData, setPdfReportData] = useState({
    memorandum: {
      for: 'The Provincial Director, Bataan Police Provincial Office',
      from: 'PGBxPNP - Crime Analyst',
      date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
      subject: `Monthly Crime Analysis Report for ${selectedMonth === "all" ? "All Months" : selectedMonth} ${new Date().getFullYear()}`
    },
    customNotes: '',
    includeSections: {
      dataCleaning: true,
      summaryGeneration: true,
      trendAnalysis: true,
      rootCauses: true,
      recommendations: true,
      riskForecasting: true
    }
  });
  const [showCleanupDropdown, setShowCleanupDropdown] = useState(false);
  const [cleanupLoading, setCleanupLoading] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [connectionError, setConnectionError] = useState(null);
  const [newIncident, setNewIncident] = useState(BLANK_INCIDENT);
  // Firestore functions
  const loadIncidents = async () => {
    try {
      setLoading(true);
      setFirestoreStatus('connecting');
      setConnectionError(null);
      // Check if we're online before attempting to connect
      if (!navigator.onLine) {
        throw new Error('No internet connection');
      }
      const incidentsRef = collection(db, 'incidents');
      const querySnapshot = await getDocs(incidentsRef);
      const incidentsData = [];
      const seenIds = new Set();
      const duplicateIds = new Set();
      const documentsToDelete = [];
      // First pass: identify duplicates and collect documents to delete
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        const incidentData = {
          ...data,
          legacyId: data?.id,
          id: doc.id
        };
        if (seenIds.has(incidentData.id)) {
          duplicateIds.add(incidentData.id);
          documentsToDelete.push(doc.ref);
          console.warn('⚠️ Found duplicate incident ID:', incidentData.id, '- will be automatically cleaned up');
        } else {
        seenIds.add(incidentData.id);
        }
      });
      // Second pass: collect clean data (excluding duplicates)
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        const incidentData = {
          ...data,
          legacyId: data?.id,
          id: doc.id
        };
        // Only include non-duplicate incidents
        if (!duplicateIds.has(incidentData.id) || !seenIds.has(incidentData.id)) {
        // Clean the data when loading from Firestore
        const cleanedIncident = cleanIncidentData(incidentData);
        incidentsData.push(cleanedIncident);
        }
      });
      // Automatically clean up duplicates if any were found
      if (documentsToDelete.length > 0 && !isViewOnly) {
        try {
          const batch = writeBatch(db);
          documentsToDelete.forEach(docRef => {
            batch.delete(docRef);
          });
          await batch.commit();
        } catch (cleanupError) {
          console.error('❌ Error during automatic duplicate cleanup:', cleanupError);
          console.warn('💡 Duplicates were detected but could not be automatically removed. Use manual cleanup options.');
        }
      }
      setIncidents(incidentsData);
      setFirestoreStatus('connected');
      if (duplicateIds.size > 0) {
      }
    } catch (error) {
      console.error('❌ Error loading incidents:', error);
      setFirestoreStatus('error');
      // Handle different types of errors
      if (error.message === 'No internet connection') {
        setConnectionError('No internet connection. Please check your network and try again.');
      } else if (error.code === 'unavailable' || error.code === 'failed-precondition') {
        setConnectionError('Database connection failed. Please check your internet connection.');
      } else if (error.code === 'permission-denied') {
        setConnectionError('Access denied. Please check your permissions.');
      } else {
        setConnectionError('Error loading incidents. Please try again later.');
      }
    } finally {
      setLoading(false);
    }
  };
  const saveIncident = async (incidentData) => {
    if (blockViewOnly()) return;
    try {
      setLoading(true);
      setFirestoreStatus('saving');
      const incidentsRef = collection(db, 'incidents');
      const docRef = await addDoc(incidentsRef, {
        ...incidentData,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      setFirestoreStatus('connected');
      return docRef.id;
    } catch (error) {
      console.error('❌ Error saving incident:', error);
      setFirestoreStatus('error');
      throw error;
    } finally {
      setLoading(false);
    }
  };
  const updateIncident = async (incidentId, incidentData) => {
    if (blockViewOnly()) return;
    try {
      setLoading(true);
      setFirestoreStatus('saving');
      const incidentRef = doc(db, 'incidents', incidentId);
      // Check if document exists before updating
      const docSnap = await getDoc(incidentRef);
      if (!docSnap.exists()) {
        console.warn('⚠️ Document not found, creating new one with auto-generated ID');
        // Create new document with auto-generated ID instead of using the old ID
        const incidentsRef = collection(db, 'incidents');
        const newDocRef = await addDoc(incidentsRef, {
          ...incidentData,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
      } else {
        // Update existing document
        await updateDoc(incidentRef, {
          ...incidentData,
          updatedAt: new Date().toISOString()
        });
      }
      setFirestoreStatus('connected');
    } catch (error) {
      console.error('❌ Error updating incident:', error);
      setFirestoreStatus('error');
      throw error;
    } finally {
      setLoading(false);
    }
  };
  const deleteIncident = async (incidentId) => {
    if (blockViewOnly()) return;
    try {
      setLoading(true);
      setFirestoreStatus('saving');
      if (!incidentId) {
        throw new Error('Missing incident id');
      }

      // Allow callers to pass a Firestore DocumentReference directly
      const isDocRef = typeof incidentId === 'object' && incidentId !== null && typeof incidentId.path === 'string';
      const incidentRef = isDocRef ? incidentId : doc(db, 'incidents', String(incidentId));

      await deleteDoc(incidentRef);
      setFirestoreStatus('connected');
    } catch (error) {
      console.error('❌ Error deleting incident:', error);
      setFirestoreStatus('error');
      throw error;
    } finally {
      setLoading(false);
    }
  };
  const clearAllIncidents = async () => {
    if (blockViewOnly()) return;
    try {
      setLoading(true);
      setFirestoreStatus('saving');
      const incidentsRef = collection(db, 'incidents');
      const querySnapshot = await getDocs(incidentsRef);
      
      // Process deletions in batches of 500 (Firestore limit)
      const docs = querySnapshot.docs;
      const batchSize = 500;
      let deletedCount = 0;
      
      for (let i = 0; i < docs.length; i += batchSize) {
        const batch = writeBatch(db);
        const batchDocs = docs.slice(i, i + batchSize);
        
        batchDocs.forEach((doc) => {
          batch.delete(doc.ref);
        });
        
        await batch.commit();
        deletedCount += batchDocs.length;
        
        // Show progress for large deletions
        if (docs.length > batchSize) {
          console.log(`🗑️ Deleted ${deletedCount}/${docs.length} incidents...`);
        }
      }
      
      setIncidents([]);
      setFirestoreStatus('connected');
      console.log(`✅ Successfully deleted ${deletedCount} incidents`);
    } catch (error) {
      console.error('❌ Error clearing incidents:', error);
      setFirestoreStatus('error');
      throw error;
    } finally {
      setLoading(false);
    }
  };
  const cleanupDuplicateIncidents = async () => {
    if (blockViewOnly()) return;
    try {
      setLoading(true);
      setFirestoreStatus('saving');
      const incidentsRef = collection(db, 'incidents');
      const querySnapshot = await getDocs(incidentsRef);
      const incidentsMap = new Map();
      const batch = writeBatch(db);
      let duplicatesRemoved = 0;
      querySnapshot.forEach((doc) => {
        const incidentData = doc.data();
        const key = incidentData.incidentType + '_' + incidentData.date + '_' + incidentData.location;
        if (incidentsMap.has(key)) {
          // This is a duplicate, remove it
          batch.delete(doc.ref);
          duplicatesRemoved++;
        } else {
          incidentsMap.set(key, doc);
        }
      });
      if (duplicatesRemoved > 0) {
        await batch.commit();
        // Reload incidents after cleanup
        await loadIncidents();
      } else {
        console.log('✅ No duplicate incidents found');
      }
      setFirestoreStatus('connected');
    } catch (error) {
      console.error('❌ Error cleaning up duplicate incidents:', error);
      setFirestoreStatus('error');
    } finally {
      setLoading(false);
    }
  };
  const clearCurrentMonthIncidents = async () => {
    if (blockViewOnly()) return;
    try {
      setCleanupLoading(true);
      setFirestoreStatus('saving');

      const currentMonth = new Date().getMonth();
      const currentYear = new Date().getFullYear();

      const incidentsRef = collection(db, 'incidents');
      const querySnapshot = await getDocs(incidentsRef);
      
      // Filter documents that match the criteria
      const docsToDelete = [];
      querySnapshot.forEach((docSnap) => {
        const incidentData = docSnap.data();
        const incidentDate = parseIncidentDate(incidentData?.date);
        if (incidentDate && incidentDate.getMonth() === currentMonth && incidentDate.getFullYear() === currentYear) {
          docsToDelete.push(docSnap.ref);
        }
      });

      if (docsToDelete.length === 0) {
        toast.info('No incidents found for current month');
        setFirestoreStatus('connected');
        return;
      }

      // Process deletions in batches of 500
      const batchSize = 500;
      let deletedCount = 0;
      
      for (let i = 0; i < docsToDelete.length; i += batchSize) {
        const batch = writeBatch(db);
        const batchDocs = docsToDelete.slice(i, i + batchSize);
        
        batchDocs.forEach((docRef) => {
          batch.delete(docRef);
        });
        
        await batch.commit();
        deletedCount += batchDocs.length;
      }

      await loadIncidents();
      toast.success(`Successfully removed ${deletedCount} incidents from current month`);
      setFirestoreStatus('connected');
    } catch (error) {
      console.error('❌ Error clearing current month incidents:', error);
      setFirestoreStatus('error');
      toast.error('Error clearing current month incidents');
    } finally {
      setCleanupLoading(false);
    }
  };

  const clearIncidentsForMonthYear = async (monthIndex, yearNumber) => {
    if (blockViewOnly()) return;
    try {
      setCleanupLoading(true);
      setFirestoreStatus('saving');

      const incidentsRef = collection(db, 'incidents');
      const querySnapshot = await getDocs(incidentsRef);
      
      // Filter documents that match the criteria
      const docsToDelete = [];
      querySnapshot.forEach((docSnap) => {
        const incidentData = docSnap.data();
        const incidentDate = parseIncidentDate(incidentData?.date);
        if (incidentDate && incidentDate.getMonth() === monthIndex && incidentDate.getFullYear() === yearNumber) {
          docsToDelete.push(docSnap.ref);
        }
      });

      if (docsToDelete.length === 0) {
        toast.info('No incidents found for the selected month');
        setFirestoreStatus('connected');
        return { removedCount: 0 };
      }

      // Process deletions in batches of 500
      const batchSize = 500;
      let deletedCount = 0;
      
      for (let i = 0; i < docsToDelete.length; i += batchSize) {
        const batch = writeBatch(db);
        const batchDocs = docsToDelete.slice(i, i + batchSize);
        
        batchDocs.forEach((docRef) => {
          batch.delete(docRef);
        });
        
        await batch.commit();
        deletedCount += batchDocs.length;
      }

      await loadIncidents();
      toast.success(`Successfully removed ${deletedCount} incidents for the selected month`);
      setFirestoreStatus('connected');
      return { removedCount: deletedCount };
    } catch (error) {
      console.error('❌ Error clearing incidents for month/year:', error);
      setFirestoreStatus('error');
      toast.error('Error clearing incidents for the selected month');
      throw error;
    } finally {
      setCleanupLoading(false);
    }
  };

  const clearIncidentsForYear = async (yearNumber) => {
    if (blockViewOnly()) return;
    try {
      setCleanupLoading(true);
      setFirestoreStatus('saving');

      const incidentsRef = collection(db, 'incidents');
      const querySnapshot = await getDocs(incidentsRef);
      
      // Filter documents that match the criteria
      const docsToDelete = [];
      querySnapshot.forEach((docSnap) => {
        const incidentData = docSnap.data();
        const incidentDate = parseIncidentDate(incidentData?.date);
        if (incidentDate && incidentDate.getFullYear() === yearNumber) {
          docsToDelete.push(docSnap.ref);
        }
      });

      if (docsToDelete.length === 0) {
        toast.info(`No incidents found for year ${yearNumber}`);
        setFirestoreStatus('connected');
        return { removedCount: 0 };
      }

      // Process deletions in batches of 500
      const batchSize = 500;
      let deletedCount = 0;
      
      for (let i = 0; i < docsToDelete.length; i += batchSize) {
        const batch = writeBatch(db);
        const batchDocs = docsToDelete.slice(i, i + batchSize);
        
        batchDocs.forEach((docRef) => {
          batch.delete(docRef);
        });
        
        await batch.commit();
        deletedCount += batchDocs.length;
      }

      await loadIncidents();
      toast.success(`Successfully removed ${deletedCount} incidents for year ${yearNumber}`);
      setFirestoreStatus('connected');
      return { removedCount: deletedCount };
    } catch (error) {
      console.error('❌ Error clearing incidents for year:', error);
      setFirestoreStatus('error');
      toast.error('Error clearing incidents for the selected year');
      throw error;
    } finally {
      setCleanupLoading(false);
    }
  };
  // Function to identify and log duplicate incidents for debugging
  const identifyDuplicateIncidents = async () => {
    try {
      const incidentsRef = collection(db, 'incidents');
      const querySnapshot = await getDocs(incidentsRef);
      const incidentMap = new Map();
      const duplicates = [];
      querySnapshot.forEach((doc) => {
        const incidentData = {
          id: doc.id,
          ...doc.data()
        };
        if (incidentMap.has(incidentData.id)) {
          duplicates.push({
            id: incidentData.id,
            existingDoc: incidentMap.get(incidentData.id),
            duplicateDoc: incidentData
          });
        } else {
          incidentMap.set(incidentData.id, incidentData);
        }
      });
      if (duplicates.length > 0) {
        console.warn('🔍 Found duplicate incidents:', duplicates);
        console.warn('💡 Total duplicates found:', duplicates.length);
        console.warn('💡 Consider using the cleanup options to resolve these issues');
      } else {
        console.log('✅ No duplicate incidents found');
      }
      return duplicates;
    } catch (error) {
      console.error('❌ Error identifying duplicate incidents:', error);
      return [];
    }
  };
  // Function to manually clean up duplicates
  const manualCleanupDuplicates = async () => {
    if (blockViewOnly()) return;
    try {
      setCleanupLoading(true);
      setFirestoreStatus('saving');
      const incidentsRef = collection(db, 'incidents');
      const querySnapshot = await getDocs(incidentsRef);
      const incidentMap = new Map();
      const documentsToDelete = [];
      // Identify duplicates and collect documents to delete
      querySnapshot.forEach((doc) => {
        const incidentData = {
          id: doc.id,
          ...doc.data()
        };
        if (incidentMap.has(incidentData.id)) {
          documentsToDelete.push(doc.ref);
        } else {
          incidentMap.set(incidentData.id, incidentData);
        }
      });
      if (documentsToDelete.length > 0 && !isViewOnly) {
        const batch = writeBatch(db);
        documentsToDelete.forEach(docRef => {
          batch.delete(docRef);
        });
        await batch.commit();
        console.log(`✅ Successfully cleaned up ${documentsToDelete.length} duplicate incidents`);
        // Reload incidents after cleanup
        await loadIncidents();
        alert(`✅ Successfully cleaned up ${documentsToDelete.length} duplicate incidents`);
      } else {
        alert('✅ No duplicates found to clean up');
      }
      setFirestoreStatus('connected');
    } catch (error) {
      console.error('❌ Error during manual duplicate cleanup:', error);
      setFirestoreStatus('error');
      alert('❌ Error during duplicate cleanup: ' + error.message);
    } finally {
      setCleanupLoading(false);
    }
  };
  // Load incidents on component mount
  useEffect(() => {
    loadIncidents();
  }, []);
  // Close cleanup dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showCleanupDropdown && !event.target.closest('.relative')) {
        setShowCleanupDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showCleanupDropdown]);
  // Monitor online/offline status
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setConnectionError(null);
    };
    const handleOffline = () => {
      setIsOnline(false);
      setConnectionError('No internet connection');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);
  // Clean existing data when incidents are loaded
  useEffect(() => {
    if (incidents.length > 0) {
      const cleanedIncidents = incidents.map(incident => cleanIncidentData(incident));
      // Remove duplicates by ID, keeping the most recent one
      const uniqueIncidents = cleanedIncidents.reduce((acc, incident) => {
        const existingIndex = acc.findIndex(item => item.id === incident.id);
        if (existingIndex === -1) {
          acc.push(incident);
        } else {
          // Replace with the more recent version (based on updatedAt or createdAt)
          const existing = acc[existingIndex];
          const existingTime = existing.updatedAt || existing.createdAt || '';
          const newTime = incident.updatedAt || incident.createdAt || '';
          if (newTime > existingTime) {
            acc[existingIndex] = incident;
          }
        }
        return acc;
      }, []);
      // Only update if there were changes
      const hasChanges = uniqueIncidents.length !== incidents.length || 
        uniqueIncidents.some((incident, index) => 
          JSON.stringify(incident) !== JSON.stringify(incidents[index])
        );
      if (hasChanges) {
        console.log('Cleaning existing incident data and removing duplicates...');
        console.log(`Original count: ${incidents.length}, Cleaned count: ${uniqueIncidents.length}`);
        setIncidents(uniqueIncidents);
      }
      // Debug: Check for duplicate IDs
      const ids = uniqueIncidents.map(incident => incident.id);
      const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index);
      if (duplicateIds.length > 0) {
        console.warn('⚠️ Found duplicate incident IDs:', duplicateIds);
      } else {
        console.log('✅ No duplicate IDs found');
      }
    }
  }, [incidents.length]); // Only run when incidents array length changes
  const handleAddIncident = async () => {
    if (blockViewOnly()) return;
    // Required fields must be filled so every saved report is complete
    const missing = REQUIRED_ADD_FIELDS.filter(([key]) => !String(newIncident[key] ?? "").trim()).map(([, label]) => label);
    if (missing.length) {
      setAddAttempted(true);
      toast.error(`Please fill in: ${missing.join(", ")}`);
      return;
    }
    // "When" decides the month/year the report is filed under
    if (!extractMonthFromDate(newIncident.date) || !extractYearFromDate(newIncident.date)) {
      setAddAttempted(true);
      toast.error('"When" needs a month and year, e.g. December 1, 2026 2:30 PM');
      return;
    }
    try {
    // Auto-identify incident type if not specified
      let finalIncidentType = newIncident.incidentType || identifyIncidentType(newIncident.description);
      // Format "Other" type with description from "What" field
      if (finalIncidentType === "Other" && newIncident.description) {
        finalIncidentType = `Other (${newIncident.description})`;
      }
      // Validate and clean the incident data
      const validatedIncident = cleanIncidentData({
      ...newIncident,
        incidentType: finalIncidentType
      });
      const extractedMonth = extractMonthFromDate(validatedIncident.date);
      const extractedYear = extractYearFromDate(validatedIncident.date);
      
      // Extract municipality and district from location
      const locationInfo = extractLocationInfo(validatedIncident.location);
      
      console.log('📅 Date extraction:', {
        input: validatedIncident.date,
        extractedMonth,
        extractedYear,
        location: validatedIncident.location,
        extractedMunicipality: locationInfo.municipality,
        extractedDistrict: locationInfo.district
      });
      
      const incidentData = {
        ...validatedIncident,
        month: extractedMonth,
        year: extractedYear,
        district: validatedIncident.district || locationInfo.district,
        municipality: validatedIncident.municipality || locationInfo.municipality,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      // Save to Firestore
      const newId = await saveIncident(incidentData);
      // Reload incidents from Firestore
      await loadIncidents();
      // Reset form
    setNewIncident(BLANK_INCIDENT);
    deptAutoRef.current = true;
    setShowAddModal(false);
    // Tell where the report was filed (the list may be showing another month) + quick View
    const filedUnder = [incidentData.month, incidentData.year].filter(Boolean).join(" ");
    const inCurrentView =
      (selectedMonth === "all" || selectedMonth === incidentData.month) &&
      (selectedYear === "all" || String(selectedYear) === String(incidentData.year));
    toast.success("Report saved", {
      description: filedUnder
        ? `Filed under ${filedUnder}.${inCurrentView ? " It is at the top of the list." : " Open \"Last added\" to see it."}`
        : "Open \"Last added\" to see it.",
      action: { label: "View", onClick: () => openIncidentDetails({ ...incidentData, id: newId }) },
      duration: 8000,
    });
    } catch (error) {
      console.error('Error adding incident:', error);
      alert('Error adding incident. Please try again.');
    }
  };
  // Function to handle district change and update municipality
  const handleDistrictChange = (district) => {
    const municipalitiesForDistrict = municipalitiesByDistrict[district] || [];
    const firstMunicipality = municipalitiesForDistrict[0] || "";
    setNewIncident({
      ...newIncident,
      district: district,
      municipality: firstMunicipality
    });
  };
  // Function to handle incident type change with "Other" formatting
  const handleIncidentTypeChange = (incidentType) => {
    // Chosen by the user → stop auto-detecting (clearing the box turns auto-detect back on)
    deptAutoRef.current = !incidentType;
    let finalIncidentType = incidentType;
    // Format "Other" type with description from "What" field
    if (incidentType === "Other" && newIncident.description) {
      finalIncidentType = `Other (${newIncident.description})`;
      console.log('🔄 Formatting Other type:', finalIncidentType);
    }
    setNewIncident({
      ...newIncident,
      incidentType: finalIncidentType
    });
  };
  // ── Paste from Viber ─────────────────────────────────────────────
  const VIBER_FIELD_LABELS = {
    incidentType: "Department",
    description: "What",
    date: "When",
    location: "Where",
    officer: "Who",
    why: "Why",
    district: "District",
    municipality: "Municipality",
    actionType: "Action type",
    actionDate: "Action date",
    how: "How",
    actionDescription: "Action taken",
    assignedOfficer: "Assigned officer",
    followUpNotes: "Other information",
    link: "Link",
  };

  const applyViberReport = (text) => {
    const source = String(text ?? "").trim();
    if (!source) {
      toast.error("Paste a report message first.");
      return;
    }
    const { fields, unlabeled } = parseViberReport(source, { incidentTypes, actionTypes });

    // Guess the department from the description when the message has none
    if (!fields.incidentType && fields.description) {
      const guessed = identifyIncidentType(fields.description);
      if (guessed && guessed !== "Other" && incidentTypes.includes(guessed)) {
        fields.incidentType = guessed;
      }
    }

    if (Object.keys(fields).length === 0) {
      setViberFilled({ labels: [], unlabeled, muniGuessed: false });
      toast.error("Couldn't find any report details in the pasted text.");
      return;
    }

    // Department / action type not in the choices → fall back to "Other"
    // ("Other" department is saved as "Other (WHAT)" below)
    if (!fields.incidentType) fields.incidentType = "Other";
    if (!fields.actionType) fields.actionType = "Other";

    // The pasted report replaces the whole form, so details from an earlier paste or
    // half-typed values never get mixed into this report. Fields the message doesn't
    // have are left empty (and highlighted) instead of keeping old values.
    deptAutoRef.current = true;
    const muniFound = Boolean(fields.municipality && fields.district);
    setNewIncident((prev) => {
      const next = { ...BLANK_INCIDENT, ...fields };
      if (!muniFound) {
        // No town in the message: keep the district/municipality already chosen
        next.district = prev.district;
        next.municipality = prev.municipality;
      }
      // Municipality must belong to the district
      if (!(municipalitiesByDistrict[next.district] || []).includes(next.municipality)) {
        next.municipality = (municipalitiesByDistrict[next.district] || [])[0] || "";
      }
      // Keep the existing "Other (description)" formatting rule
      if (next.incidentType === "Other" || (next.incidentType || "").startsWith("Other (")) {
        next.incidentType = next.description ? `Other (${next.description})` : "Other";
      }
      return next;
    });

    const labels = Object.keys(fields).map((k) => VIBER_FIELD_LABELS[k]).filter(Boolean);
    const missing = REQUIRED_ADD_FIELDS
      .filter(([key]) => key !== "municipality" && !String(fields[key] ?? "").trim())
      .map(([, label]) => label);
    setViberFilled({ labels, unlabeled, muniGuessed: !muniFound });
    setAddAttempted(true);
    if (missing.length) {
      toast.warning(`Filled ${labels.length} field${labels.length === 1 ? "" : "s"}. Still needed: ${missing.join(", ")}.`);
    } else {
      toast.success(`Filled ${labels.length} field${labels.length === 1 ? "" : "s"} from the pasted report. Please review before saving.`);
    }
  };

  // Required fields still empty (after a paste or a Save attempt) → highlighted in amber
  const isMissing = (key) => addAttempted && !String(newIncident[key] ?? "").trim();
  const missingRing = (key) => (isMissing(key) ? "border-amber-400 bg-amber-50/50 focus-visible:border-amber-500 focus-visible:ring-amber-200" : "");
  const missingAddFields = REQUIRED_ADD_FIELDS.filter(([key]) => !String(newIncident[key] ?? "").trim()).map(([, label]) => label);

  // A whole report pasted into a single field (e.g. "What") is split into every field
  // instead of being dumped into that one box. Normal one-field pastes are left alone.
  const handleReportPasteInField = (e) => {
    const pasted = e.clipboardData?.getData("text");
    if (pasted && looksLikeReport(pasted)) {
      e.preventDefault();
      setViberText(pasted);
      applyViberReport(pasted);
    }
  };

  const handlePasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text || !text.trim()) {
        toast.error("Your clipboard is empty. Copy the report from Viber first.");
        return;
      }
      setViberText(text);
      applyViberReport(text);
    } catch {
      toast.error("Couldn't read the clipboard. Click the box below and press Ctrl+V instead.");
    }
  };

  // Clear the paste box each time the Add form opens
  useEffect(() => {
    if (showAddModal) {
      setViberText("");
      setViberFilled(null);
      setAddAttempted(false);
    }
  }, [showAddModal]);

  // Function to handle description change and update "Other" type formatting
  const handleDescriptionChange = (description) => {
    let finalIncidentType = newIncident.incidentType;
    // If type is "Other", update the formatting with new description
    if (newIncident.incidentType === "Other" || newIncident.incidentType.startsWith("Other (")) {
      if (description) {
        finalIncidentType = `Other (${description})`;
        console.log('🔄 Updating Other type with description:', finalIncidentType);
      } else {
        finalIncidentType = "Other";
        console.log('🔄 Clearing Other type description');
      }
    }
    // Auto-detect the department from "What" while it hasn't been chosen manually
    if (!newIncident.incidentType) deptAutoRef.current = true;
    if (deptAutoRef.current && !finalIncidentType.startsWith("Other")) {
      const detected = detectIncidentType(description, "", incidentTypes);
      finalIncidentType = detected && detected !== "Other" ? detected : "";
    }
    setNewIncident({
      ...newIncident,
      description: description,
      incidentType: finalIncidentType
    });
  };
  const handleEditIncident = async () => {
    if (blockViewOnly()) return;
    try {
      // Format "Other" type with description from "What" field
      let finalIncidentType = editingIncident.incidentType;
      if (finalIncidentType === "Other" && editingIncident.description) {
        finalIncidentType = `Other (${editingIncident.description})`;
      }
      // Validate and clean the incident data before updating
      const validatedIncident = validateIncidentForEdit({
        ...editingIncident,
        incidentType: finalIncidentType
      });
      const extractedMonth = extractMonthFromDate(validatedIncident.date);
      const extractedYear = extractYearFromDate(validatedIncident.date);
      
      // Extract municipality and district from location
      const locationInfo = extractLocationInfo(validatedIncident.location);
      
      console.log('📅 Date extraction (edit):', {
        input: validatedIncident.date,
        extractedMonth,
        extractedYear,
        location: validatedIncident.location,
        extractedMunicipality: locationInfo.municipality,
        extractedDistrict: locationInfo.district
      });
      
      const incidentData = {
        ...validatedIncident,
        month: extractedMonth,
        year: extractedYear,
        district: validatedIncident.district || locationInfo.district,
        municipality: validatedIncident.municipality || locationInfo.municipality,
        updatedAt: new Date().toISOString()
      };
      // Update in Firestore
      await updateIncident(String(editingIncident.id), incidentData);
      // Reload incidents from Firestore
      await loadIncidents();
    setEditingIncident(null);
    setShowEditModal(false);
    } catch (error) {
      console.error('Error updating incident:', error);
      alert('Error updating incident. Please try again.');
    }
  };
  // Function to handle district change in edit modal
  const handleEditDistrictChange = (district) => {
    const municipalitiesForDistrict = municipalitiesByDistrict[district] || [];
    const firstMunicipality = municipalitiesForDistrict[0] || "";
    setEditingIncident({
      ...editingIncident,
      district: district,
      municipality: firstMunicipality
    });
  };
  const handleDeleteIncident = async (id) => {
    if (blockViewOnly()) return;
    if (window.confirm('Are you sure you want to delete this incident? This action cannot be undone.')) {
      try {
        await deleteIncident(String(id));
        await loadIncidents(); // Reload from Firestore
      } catch (error) {
        console.error('Error deleting incident:', error);
        alert('Error deleting incident. Please try again.');
      }
    }
  };
  // Import Excel functionality
  const handleImportExcel = () => {
    if (blockViewOnly()) return;
    fileInputRef.current?.click();
  };
  const normalizeIncidentField = (value) => {
    if (value === null || value === undefined) return '';
    return String(value).trim().toLowerCase().replace(/\s+/g, ' ');
  };
  const buildIncidentDedupeKey = (incident) => {
    // Use only the most unique fields to avoid false duplicate detection
    // Focus on date, location, and description as primary identifiers
    const date = normalizeIncidentField(incident?.date);
    const location = normalizeIncidentField(incident?.location);
    const description = normalizeIncidentField(incident?.description);
    
    // Only treat as duplicate if date, location AND description are exactly the same
    // This prevents different incidents from being marked as duplicates
    return [date, location, description].join('|');
  };
  const saveImportedIncidents = async (rawIncidents) => {
    if (blockViewOnly()) return;
    console.log('🔍 Starting import process with', rawIncidents.length, 'incidents from file');
    
    // DISABLED: No duplicate checking - import ALL incidents
    // const existingKeys = new Set((incidents || []).map(buildIncidentDedupeKey));
    // const fileKeys = new Set();

    const uniqueForImport = [];
    let skippedDuplicatesInFile = 0;
    let skippedExisting = 0;

    for (const incident of rawIncidents) {
      // DISABLED: Skip duplicate detection completely
      // const key = buildIncidentDedupeKey(incident);
      // console.log('📊 Processing incident:', {
      //   description: incident.description?.substring(0, 50) + '...',
      //   date: incident.date,
      //   location: incident.location?.substring(0, 30) + '...',
      //   dedupeKey: key
      // });
      
      // DISABLED: No key validation
      // if (!key || key === '||') {
      //   console.log('⚠️ Skipping incident with empty key');
      //   continue;
      // }
      // if (fileKeys.has(key)) {
      //   console.log('🔄 Skipping duplicate within file');
      //   skippedDuplicatesInFile++;
      //   continue;
      // }
      // fileKeys.add(key);
      // if (existingKeys.has(key)) {
      //   console.log('📋 Skipping already existing incident');
      //   skippedExisting++;
      //   continue;
      // }
      
      console.log('✅ Adding incident to import queue:', {
        description: incident.description?.substring(0, 50) + '...',
        date: incident.date,
        location: incident.location?.substring(0, 30) + '...'
      });
      uniqueForImport.push(incident);
    }

    console.log('📈 Import summary:', {
      totalFromFile: rawIncidents.length,
      uniqueForImport: uniqueForImport.length,
      skippedDuplicatesInFile,
      skippedExisting
    });

    if (uniqueForImport.length === 0) {
      alert(`No incidents to import.`);
      return;
    }

    try {
      setLoading(true);
      setFirestoreStatus('saving');
      const batch = writeBatch(db);
      const incidentsRef = collection(db, 'incidents');
      uniqueForImport.forEach((incident) => {
        const docRef = doc(incidentsRef);
        batch.set(docRef, {
          ...incident,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
      });
      await batch.commit();
      await loadIncidents();
      setFirestoreStatus('connected');
      alert(`Successfully imported ${uniqueForImport.length} incidents. No duplicates were skipped - all data imported!`);
    } catch (error) {
      console.error('Error saving imported incidents:', error);
      setFirestoreStatus('error');
      alert('Error saving imported incidents to database. Please try again.');
    } finally {
      setLoading(false);
    }
  };
  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    // Check file type
    const isExcel = file.name.endsWith('.xlsx') || file.name.endsWith('.xls');
    const isCSV = file.name.endsWith('.csv');
    if (!isExcel && !isCSV) {
      alert('Please select a valid Excel file (.xlsx, .xls) or CSV file (.csv)');
      return;
    }
    const reader = new FileReader();
    if (isCSV) {
      // Handle CSV files - treat as single month data
      reader.onload = async (e) => {
        try {
          const text = e.target.result;
          const lines = text.split('\n');
          const headers = lines[0].split(',').map(header => header.trim());
          // Debug: Log the headers found
          const importedIncidents = [];
          for (let i = 1; i < lines.length; i++) {
            if (lines[i].trim() === '') continue;
            const values = lines[i].split(',').map(value => value.trim());
            // Map to new structure based on user's Excel format
            const description = values[headers.indexOf('What')] || values[headers.indexOf('WHAT')] || values[headers.indexOf('Description')] || values[headers.indexOf('DESCRIPTION')] || '';
            
            // Get location and extract municipality/district from it
            const locationValue = values[headers.indexOf('WHERE')] || values[headers.indexOf('Location')] || '';
            const locationInfo = extractLocationInfo(locationValue);
            
            const incident = {
              id: importedIncidents.length + 1,
              incidentType: values[headers.indexOf('Type')] || values[headers.indexOf('TYPE')] || identifyIncidentType(description),
              location: locationValue,
              district: values[headers.indexOf('DISTRICT')] || values[headers.indexOf('District')] || locationInfo.district,
              municipality: values[headers.indexOf('MUNICIPALITY')] || values[headers.indexOf('Municipality')] || locationInfo.municipality,
              date: values[headers.indexOf('WHEN')] || '',
              time: values[headers.indexOf('Time')] || values[headers.indexOf('TIME')] || '',
              description: description,
              status: values[headers.indexOf('Status')] || values[headers.indexOf('STATUS')] || 'Active',
              officer: values[headers.indexOf('WHO')] || values[headers.indexOf('Officer')] || values[headers.indexOf('OFFICER')] || '',
              witnesses: values[headers.indexOf('Witnesses')] || values[headers.indexOf('WITNESSES')] || '',
              evidence: values[headers.indexOf('Evidence')] || values[headers.indexOf('EVIDENCE')] || '',
              why: values[headers.indexOf('WHY')] || values[headers.indexOf('Why')] || '',
              how: values[headers.indexOf('HOW')] || values[headers.indexOf('How')] || '',
              link: values[headers.indexOf('LINK')] || values[headers.indexOf('Link')] || '',
              month: extractMonthFromDate(values[headers.indexOf('WHEN')] || ''),
              // Map ACTION TAKEN to new action fields
              actionType: values[headers.indexOf('ACTION TAKEN')] || values[headers.indexOf('Action Taken')] || values[headers.indexOf('ActionType')] || '',
              actionDescription: values[headers.indexOf('ACTION TAKEN')] || values[headers.indexOf('Action Taken')] || values[headers.indexOf('ActionDescription')] || '',
              assignedOfficer: values[headers.indexOf('WHO')] || values[headers.indexOf('Assigned Officer')] || values[headers.indexOf('AssignedOfficer')] || '',
              actionDate: values[headers.indexOf('WHEN')] || '',
              completionDate: values[headers.indexOf('Completion Date')] || values[headers.indexOf('CompletionDate')] || '',
              followUpNotes: values[headers.indexOf('Follow Up Notes')] || values[headers.indexOf('FollowUpNotes')] || '',
              priority: values[headers.indexOf('Priority')] || values[headers.indexOf('PRIORITY')] || 'Medium',
            };
            // Only add incidents that have at least some basic data
            if (incident.incidentType || incident.description || incident.location || incident.officer) {
              importedIncidents.push(incident);
            }
          }
          if (importedIncidents.length > 0) {
            await saveImportedIncidents(importedIncidents);
          } else {
            alert('No valid data found in the CSV file.');
          }
        } catch (error) {
          alert('Error reading CSV file. Please make sure it\'s a valid CSV file with the correct format.');
        }
      };
      reader.readAsText(file);
    } else {
      // Handle Excel files using XLSX library
      reader.onload = async (e) => {
        try {
          const data = new Uint8Array(e.target.result);
          const workbook = XLSX.read(data, { type: 'array' });
          const importedIncidents = [];
          // Process each sheet in the workbook
          workbook.SheetNames.forEach(sheetName => {
            const worksheet = workbook.Sheets[sheetName];
            const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
            if (jsonData.length === 0) return;
            // Get headers from first row
            const headers = jsonData[0].map(header => header ? header.toString().trim() : '');
            // Process data rows
            for (let i = 1; i < jsonData.length; i++) {
              const row = jsonData[i];
              if (!row || row.length === 0) continue;
              const values = row.map(value => value ? value.toString().trim() : '');
              // Process all data from the Excel sheet
              const dateValue = values[headers.indexOf('WHEN')] || '';
              const month = extractMonthFromDate(dateValue);
              const year = extractYearFromDate(dateValue);
              
              // Get description from What column
              const description = values[headers.indexOf('What')] || values[headers.indexOf('WHAT')] || values[headers.indexOf('Description')] || values[headers.indexOf('DESCRIPTION')] || '';
              
              // Get incident type from Type column, fallback to auto-identification
              const typeValue = values[headers.indexOf('Type')] || values[headers.indexOf('TYPE')] || '';
              const incidentType = typeValue || identifyIncidentType(description);
              
              // Get location and extract municipality/district from it
              const locationValue = values[headers.indexOf('WHERE')] || values[headers.indexOf('Location')] || '';
              const locationInfo = extractLocationInfo(locationValue);
              
              const incident = {
                id: importedIncidents.length + 1,
                incidentType: incidentType,
                location: locationValue,
                district: values[headers.indexOf('DISTRICT')] || values[headers.indexOf('District')] || locationInfo.district,
                municipality: values[headers.indexOf('MUNICIPALITY')] || values[headers.indexOf('Municipality')] || locationInfo.municipality,
                date: dateValue || '',
                time: values[headers.indexOf('Time')] || values[headers.indexOf('TIME')] || '',
                description: description,
                status: values[headers.indexOf('Status')] || values[headers.indexOf('STATUS')] || 'Active',
                officer: values[headers.indexOf('WHO')] || values[headers.indexOf('Officer')] || values[headers.indexOf('OFFICER')] || '',
                witnesses: values[headers.indexOf('Witnesses')] || values[headers.indexOf('WITNESSES')] || '',
                evidence: values[headers.indexOf('Evidence')] || values[headers.indexOf('EVIDENCE')] || '',
                why: values[headers.indexOf('WHY')] || values[headers.indexOf('Why')] || '',
                how: values[headers.indexOf('HOW')] || values[headers.indexOf('How')] || '',
                link: values[headers.indexOf('LINK')] || values[headers.indexOf('Link')] || '',
                month: month || '',
                year: year || '',
                // Map ACTION TAKEN to new action fields
                actionType: values[headers.indexOf('ACTION TAKEN')] || values[headers.indexOf('Action Taken')] || values[headers.indexOf('ActionType')] || '',
                actionDescription: values[headers.indexOf('Action Description')] || values[headers.indexOf('ActionDescription')] || '',
                assignedOfficer: values[headers.indexOf('Assigned Officer')] || values[headers.indexOf('AssignedOfficer')] || '',
                actionDate: values[headers.indexOf('Action Date')] || values[headers.indexOf('ActionDate')] || '',
                completionDate: values[headers.indexOf('Completion Date')] || values[headers.indexOf('CompletionDate')] || '',
                followUpNotes: values[headers.indexOf('Follow Up Notes')] || values[headers.indexOf('FollowUpNotes')] || '',
                priority: values[headers.indexOf('Priority')] || values[headers.indexOf('PRIORITY')] || 'Medium',
              };
              // Only add incidents that have at least some basic data
              if (incident.incidentType || incident.description || incident.location || incident.officer) {
                // Debug: Log the processed incident data
                console.log('📊 Processed incident from Excel:', {
                  headers: headers,
                  values: values,
                  incident: incident
                });
                importedIncidents.push(incident);
              }
            }
          });
          if (importedIncidents.length > 0) {
            await saveImportedIncidents(importedIncidents);
          } else {
            alert('No valid data found in the Excel file.');
          }
        } catch (error) {
          console.error('Error reading Excel file:', error);
          alert('Error reading Excel file. Please make sure it\'s a valid Excel file with the correct format.');
        }
      };
      reader.readAsArrayBuffer(file);
    }
    event.target.value = ''; // Reset file input
  };
  // Function to reset data to sample data with proper municipality detection
  // Helper function to extract month from date text
  const extractMonthFromDate = (dateString) => {
    if (!dateString) return '';
        const monthNames = [
          'January', 'February', 'March', 'April', 'May', 'June',
          'July', 'August', 'September', 'October', 'November', 'December'
        ];
    const monthAbbreviations = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
    ];
    // First try to parse as a Date object
    try {
      const date = new Date(dateString);
      if (!isNaN(date.getTime())) {
        return monthNames[date.getMonth()];
      }
    } catch (error) {
      // Continue to text parsing
    }
    // Check if dateString contains month name (full name)
        for (let i = 0; i < monthNames.length; i++) {
          if (dateString.toLowerCase().includes(monthNames[i].toLowerCase())) {
            return monthNames[i];
          }
        }
    // Check if dateString contains month abbreviation
    for (let i = 0; i < monthAbbreviations.length; i++) {
      if (dateString.toLowerCase().includes(monthAbbreviations[i].toLowerCase())) {
        return monthNames[i];
      }
    }
    // Try to extract month from MM/DD/YYYY or DD/MM/YYYY format
    const dateMatch = dateString.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (dateMatch) {
      const [_, first, second, year] = dateMatch;
      // Assume MM/DD/YYYY format (you can adjust this logic if needed)
      const monthIndex = parseInt(first) - 1;
      if (monthIndex >= 0 && monthIndex < 12) {
        return monthNames[monthIndex];
      }
    }
    // Try to extract month from YYYY-MM-DD format
    const isoMatch = dateString.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (isoMatch) {
      const [_, year, month, day] = isoMatch;
      const monthIndex = parseInt(month) - 1;
      if (monthIndex >= 0 && monthIndex < 12) {
        return monthNames[monthIndex];
      }
    }
    return '';
  };

  // Extract municipality and district from location string
  const extractLocationInfo = (locationString) => {
    if (!locationString) return { municipality: 'Balanga City', district: '1ST DISTRICT' };
    
    // Common municipalities in Bataan and their districts
    const municipalityMap = {
      'Abucay': '1ST DISTRICT',
      'Orani': '1ST DISTRICT',
      'Samal': '1ST DISTRICT',
      'Hermosa': '1ST DISTRICT',
      'Balanga City': '2ND DISTRICT',
      'Pilar': '2ND DISTRICT',
      'Orion': '2ND DISTRICT',
      'Limay': '2ND DISTRICT',
      'Bagac': '3RD DISTRICT',
      'Dinalupihan': '3RD DISTRICT',
      'Mariveles': '3RD DISTRICT',
      'Morong': '3RD DISTRICT'
    };

    // Extract municipality from location string
    let municipality = 'Balanga City'; // default
    let district = '2ND DISTRICT'; // default (Balanga City is in 2nd District)

    // Check for municipality names in the location string
    for (const [muni, dist] of Object.entries(municipalityMap)) {
      if (locationString.toLowerCase().includes(muni.toLowerCase())) {
        municipality = muni;
        district = dist;
        break;
      }
    }

    return { municipality, district };
  };

  // Helper function to extract year from date text
  const extractYearFromDate = (dateString) => {
    if (!dateString) return '';
    // First try to parse as a Date object
    try {
      const date = new Date(dateString);
      if (!isNaN(date.getTime())) {
        return date.getFullYear().toString();
      }
    } catch (error) {
      // Continue to text parsing
    }
    // Try to extract year from various formats
    // YYYY-MM-DD format
    const isoMatch = dateString.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (isoMatch) {
      return isoMatch[1];
    }
    // MM/DD/YYYY or DD/MM/YYYY format
    const dateMatch = dateString.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (dateMatch) {
      return dateMatch[3];
    }
    // Any 4-digit year in the text
      const yearMatch = dateString.match(/\b(20\d{2})\b/);
    if (yearMatch) {
      return yearMatch[1];
    }
    // Try to find year in various formats
    const yearPatterns = [
      /\b(20\d{2})\b/,  // 2024, 2023, etc.
      /\b(19\d{2})\b/,  // 1999, 1998, etc.
      /\b(\d{4})\b/     // Any 4-digit number
    ];
    for (const pattern of yearPatterns) {
      const match = dateString.match(pattern);
      if (match) {
        const year = parseInt(match[1]);
        if (year >= 1900 && year <= 2100) {
          return year.toString();
        }
      }
    }
      return '';
  };
  // Data validation and cleaning functions
  const cleanIncidentData = (incident) => {
    const cleaned = { ...incident };
    // Clean date field - allow any text input but validate basic format
    if (cleaned.date && typeof cleaned.date === 'string') {
      // If the date field contains text that looks like a description, clear it
      if (cleaned.date.length > 100 || cleaned.date.includes('Arrest') || cleaned.date.includes('resident')) {
        console.log('Clearing invalid date field:', cleaned.date);
        cleaned.date = '';
      }
      // For text input, we allow any reasonable date format
      // Just ensure it's not empty and not too long
      if (cleaned.date.trim() === '') {
        cleaned.date = '';
      }
    }
    // Ensure all required fields are strings
    cleaned.incidentType = cleaned.incidentType || '';
    cleaned.location = cleaned.location || '';
    cleaned.description = cleaned.description || '';
    cleaned.officer = cleaned.officer || '';
            cleaned.status = cleaned.status || 'Active';
    return cleaned;
  };
  const validateIncidentForEdit = (incident) => {
    const cleaned = cleanIncidentData(incident);
    // For text input, just ensure the date field is a reasonable string
    if (cleaned.date && typeof cleaned.date === 'string') {
      // Trim whitespace and ensure it's not too long
      cleaned.date = cleaned.date.trim();
      if (cleaned.date.length > 100) {
        cleaned.date = cleaned.date.substring(0, 100);
      }
    }
    return cleaned;
  };
  // Ensure unique incidents by ID to prevent duplicate keys
  const uniqueIncidents = incidents.reduce((acc, incident) => {
    if (!acc.find(item => item.id === incident.id)) {
      acc.push(incident);
    }
    return acc;
  }, []);
  // When a report was entered in the system (createdAt), as a number for sorting
  const addedTime = (incident) => Date.parse(incident?.createdAt || "") || 0;
  // "5 min ago" / "Yesterday, 3:20 PM" / "Nov 4, 2026, 9:35 AM"
  const formatAddedAt = (incident) => {
    const t = addedTime(incident);
    if (!t) return "";
    const diffMin = Math.floor((Date.now() - t) / 60000);
    if (diffMin < 1) return "Just now";
    if (diffMin < 60) return `${diffMin} min ago`;
    if (diffMin < 24 * 60) return `${Math.floor(diffMin / 60)} hr ago`;
    return new Date(t).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
  };
  // ── Monthly Excel export ──
  const openExportModal = () => {
    // Start from what the list is showing: its year and (if one is picked) its month
    const year = selectedYear && selectedYear !== "all" ? String(selectedYear) : String(new Date().getFullYear());
    setExportYear(year);
    setExportMonths(selectedMonth && selectedMonth !== "all" ? [selectedMonth] : [...MONTH_NAMES]);
    setShowExportModal(true);
  };
  const toggleExportMonth = (month) => {
    setExportMonths((prev) => (prev.includes(month) ? prev.filter((m) => m !== month) : [...prev, month]));
  };
  const handleExportExcel = async () => {
    if (!exportMonths.length) {
      toast.error("Pick at least one month to export.");
      return;
    }
    try {
      setExporting(true);
      const { filename, sheets, rows } = await exportIncidentsByMonth(incidents, exportYear, exportMonths);
      toast.success("Excel exported", {
        description: `${filename} — ${sheets} sheet${sheets === 1 ? "" : "s"}, ${rows} report${rows === 1 ? "" : "s"}.`,
      });
      setShowExportModal(false);
    } catch (error) {
      console.error("Export error:", error);
      toast.error("Couldn't export the Excel file. Please try again.");
    } finally {
      setExporting(false);
    }
  };
  // ── Incidents table helpers ──
  // "Other (long description…)" is shown as just "Other" (full text on hover / in details)
  const departmentLabel = (type) => {
    const t = String(type || "").trim();
    if (!t) return "No department";
    return t.startsWith("Other (") ? "Other" : t;
  };
  const departmentTone = (type) => {
    const t = String(type || "").toLowerCase();
    if (!t) return "slate";
    if (/traffic|accident|vehicular/.test(t)) return "amber";
    if (/drug/.test(t)) return "rose";
    if (/murder|homicide|rape|kidnap|assault|suicide|domestic|firearm/.test(t)) return "rose";
    if (/theft|robbery|carnap|car theft|carjack|fraud|extortion|bribery/.test(t)) return "violet";
    if (/gambling/.test(t)) return "indigo";
    if (t.startsWith("other")) return "slate";
    return "blue";
  };
  // Phone: the same row actions (edit / link / delete) in one small "more" menu on each card
  const renderPhoneRowMenu = (incident) => (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-9 rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          aria-label="Report actions"
          onClick={(e) => e.stopPropagation()}
        >
          <MoreHorizontal className="size-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={4} className="w-48" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem className="min-h-10 cursor-pointer gap-3 text-sm" onClick={() => openIncidentDetails(incident)}>
          <Eye className="size-4 text-slate-500" />
          View details
        </DropdownMenuItem>
        {!isViewOnly && (
        <DropdownMenuItem
          className="min-h-10 cursor-pointer gap-3 text-sm"
          onClick={() => {
            setShowAddModal(false);
            setShowViewModal(false);
            setShowSummaryModal(false);
            setShowPdfEditModal(false);
            setShowPdfPreviewModal(false);
            setEditingIncident(validateIncidentForEdit(incident));
            setShowEditModal(true);
          }}
        >
          <Edit className="size-4 text-slate-500" />
          Edit
        </DropdownMenuItem>
        )}
        {incident.link && (
          <DropdownMenuItem className="min-h-10 cursor-pointer gap-3 text-sm" onClick={() => window.open(incident.link, '_blank')}>
            <Link className="size-4 text-slate-500" />
            Open link
          </DropdownMenuItem>
        )}
        {!isViewOnly && (
        <>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="min-h-10 cursor-pointer gap-3 text-sm text-rose-600 focus:bg-rose-50 focus:text-rose-700"
          onClick={() => {
            setShowAddModal(false);
            setShowViewModal(false);
            setShowEditModal(false);
            setShowSummaryModal(false);
            setShowPdfEditModal(false);
            setShowPdfPreviewModal(false);
            setDeletingIncident(incident);
            setShowDeleteModal(true);
          }}
        >
          <Trash2 className="size-4 text-rose-600" />
          Delete
        </DropdownMenuItem>
        </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const renderRowActions = (incident) => (
    <>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => openIncidentDetails(incident)}
        className="text-slate-500 hover:bg-blue-50 hover:text-blue-600"
        title="View details"
        aria-label="View details"
      >
        <Eye />
      </Button>
      {!isViewOnly && (
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => {
          setShowAddModal(false);
          setShowViewModal(false);
          setShowSummaryModal(false);
          setShowPdfEditModal(false);
          setShowPdfPreviewModal(false);
          setEditingIncident(validateIncidentForEdit(incident));
          setShowEditModal(true);
        }}
        className="text-slate-500 hover:bg-slate-100 hover:text-slate-900"
        title="Edit"
        aria-label="Edit"
      >
        <Edit />
      </Button>
      )}
      {incident.link && (
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => window.open(incident.link, '_blank')}
          className="text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          title="Open link"
          aria-label="Open link"
        >
          <Link />
        </Button>
      )}
      {!isViewOnly && (
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => {
          setShowAddModal(false);
          setShowViewModal(false);
          setShowEditModal(false);
          setShowSummaryModal(false);
          setShowPdfEditModal(false);
          setShowPdfPreviewModal(false);
          setDeletingIncident(incident);
          setShowDeleteModal(true);
        }}
        className="text-slate-500 hover:bg-rose-50 hover:text-rose-600"
        title="Delete"
        aria-label="Delete"
      >
        <Trash2 />
      </Button>
      )}
    </>
  );
  const openIncidentDetails = (incident) => {
    setShowAddModal(false);
    setShowEditModal(false);
    setShowSummaryModal(false);
    setShowPdfEditModal(false);
    setShowPdfPreviewModal(false);
    setViewingIncident(incident);
    setShowViewModal(true);
  };
  const filteredIncidents = uniqueIncidents.filter((incident) => {
    // Filter out incidents with "No description available"
    const hasValidDescription = incident.description && 
                               incident.description.trim() !== "" && 
                               incident.description !== "No description available";
    const matchesMonth = selectedMonth === "all" || incident.month === selectedMonth;
    const incidentYear = incident.year != null ? String(incident.year) : "";
    const matchesYear = selectedYear === "all" || incidentYear === selectedYear;
    const matchesDistrict = filterDistrict === "all" || incident.district === filterDistrict;
    const matchesSearch = searchTerm === "" || 
                         (incident.incidentType && incident.incidentType.toLowerCase().includes(searchTerm.toLowerCase())) ||
                         (incident.location && incident.location.toLowerCase().includes(searchTerm.toLowerCase())) ||
                         (incident.municipality && incident.municipality.toLowerCase().includes(searchTerm.toLowerCase()));
    return hasValidDescription && matchesMonth && matchesYear && matchesDistrict && matchesSearch;
  })
    // Newest added first, so the report you just entered is at the top
    .sort((a, b) => addedTime(b) - addedTime(a));

  // The last reports entered (any month), for the "Last added" menu
  const recentlyAdded = uniqueIncidents
    .filter((incident) => addedTime(incident) > 0)
    .sort((a, b) => addedTime(b) - addedTime(a))
    .slice(0, 5);
  const lastAddedId = recentlyAdded[0]?.id;
  // Get available months from incidents data
  const availableMonths = [...new Set(incidents.map(incident => incident.month).filter(month => month))];
  // Get available districts from incidents data
  const availableDistricts = [...new Set(incidents.map(incident => incident.district).filter(district => district))];
  // Get available municipalities from incidents data
  const availableMunicipalities = [...new Set(incidents.map(incident => incident.municipality).filter(municipality => municipality))];

  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 5 }, (_, i) => String(currentYear - 2 + i));
  const getStatusColor = (status) => {
    switch (status) {
      case "Completed":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
      case "Under Investigation":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400";
      case "Active":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
    }
  };
  // Pagination calculations
  const totalPages = Math.ceil(filteredIncidents.length / itemsPerPage);
  const startIndex = (paginationPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedIncidents = filteredIncidents.slice(startIndex, endIndex);
  
  // Pagination functions
  const goToPage = (page) => {
    setPaginationPage(Math.max(1, Math.min(page, totalPages)));
  };
  
  const nextPage = () => {
    if (paginationPage < totalPages) {
      setPaginationPage(paginationPage + 1);
    }
  };
  
  const prevPage = () => {
    if (paginationPage > 1) {
      setPaginationPage(paginationPage - 1);
    }
  };
  
  // Reset to first page when filters change
  useEffect(() => {
    setPaginationPage(1);
  }, [filterDistrict, searchTerm, selectedMonth, selectedYear]);

  const stats = {
    total: filteredIncidents.length,
    completed: filteredIncidents.filter(i => 
      i.status === "Completed" || 
      i.status === "completed" || 
      i.status === "COMPLETED"
    ).length,
    actionTaken: filteredIncidents.filter(i => 
      i.actionType && i.actionType.trim() !== ""
    ).length,
    underInvestigation: filteredIncidents.filter(i => 
      i.status === "Under Investigation" || 
      i.status === "under investigation" || 
      i.status === "UNDER INVESTIGATION" ||
      i.status === "Under investigation"
    ).length,
    drugs: filteredIncidents.filter(i => 
      i.incidentType === "Drug-related"
    ).length,
    others: filteredIncidents.filter(i => 
      i.incidentType !== "Drug-related" && 
      i.incidentType !== "Theft" && 
      i.incidentType !== "Assault" && 
      i.incidentType !== "Traffic Violation" && 
      i.incidentType !== "Vandalism" && 
      i.incidentType !== "Fraud" && 
      i.incidentType !== "Domestic Violence" && 
      i.incidentType !== "Public Disturbance" && 
      i.incidentType !== "Property Damage" && 
      i.incidentType !== "Missing Person" && 
      i.incidentType !== "Suspicious Activity" && 
      i.incidentType !== "Environmental Violation" && 
      i.incidentType !== "Animal Control" && 
      i.incidentType !== "Fire Safety" && 
      i.incidentType !== "Emergency Response" && 
      i.incidentType !== "Other"
    ).length,
    accidents: filteredIncidents.filter(i => 
      i.incidentType === "Traffic Accident" || 
      i.incidentType === "Work Accident" || 
      i.incidentType === "Accident" ||
      i.description?.toLowerCase().includes("accident") ||
      i.description?.toLowerCase().includes("crash") ||
      i.description?.toLowerCase().includes("collision")
    ).length,
    trafficAccidents: filteredIncidents.filter(i => 
      i.incidentType === "Traffic Accident" || 
      i.incidentType === "Traffic Violation" ||
      i.description?.toLowerCase().includes("traffic") && (
        i.description?.toLowerCase().includes("accident") ||
        i.description?.toLowerCase().includes("crash") ||
        i.description?.toLowerCase().includes("collision")
      )
    ).length,
    workAccidents: filteredIncidents.filter(i => 
      i.incidentType === "Work Accident" ||
      i.description?.toLowerCase().includes("work") && (
        i.description?.toLowerCase().includes("accident") ||
        i.description?.toLowerCase().includes("injury") ||
        i.description?.toLowerCase().includes("fall")
      )
    ).length,
    otherAccidents: filteredIncidents.filter(i => 
      (i.incidentType === "Accident" || 
       i.description?.toLowerCase().includes("accident")) &&
      !(i.incidentType === "Traffic Accident" || 
        i.incidentType === "Work Accident" ||
        i.description?.toLowerCase().includes("traffic") ||
        i.description?.toLowerCase().includes("work"))
    ).length,
  };
  // Action types for dropdown
  const actionTypes = [
    "Investigation",
    "Warning Issued",
    "Citation Issued",
    "Arrest Made",
    "Case Filed",
    "Referred to Prosecutor",
    "Mediation",
    "Community Service",
    "Fine Imposed",
    "Case Dismissed",
    "Referred to Other Agency",
    "Follow-up Required",
    "No Action Required",
    "Other"
  ];
  // Priority levels
  const priorityLevels = [
    "Low",
    "Medium", 
    "High",
    "Critical"
  ];
  const getPriorityColor = (priority) => {
    switch (priority) {
      case "Critical":
        return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";
      case "High":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400";
      case "Medium":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400";
      case "Low":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";
    }
  };
  // Export functionality
  const exportToExcel = () => {
    try {
      const workbook = XLSX.utils.book_new();
      // Prepare data for export - filter out incidents with no description
      const exportData = incidents
        .filter(incident => incident.description && 
                           incident.description.trim() !== "" && 
                           incident.description !== "No description available")
        .map(incident => ({
        'Incident Type': incident.incidentType,
        'Date': incident.date,
        'Time': incident.time,
        'Location': incident.location,
        'District': incident.district,
        'Municipality': incident.municipality,
        'Who': incident.officer,
        'Description': incident.description,
        'Why': incident.why,
        'How': incident.how || '',
        'Action Type': incident.actionType,
        'Action Description': incident.actionDescription,
        'Assigned Officer': incident.assignedOfficer,
        'Action Date': incident.actionDate,
        'Priority': incident.priority,
        'Status': incident.status,
        'Follow-up Notes': incident.followUpNotes,
        'Link': incident.link
      }));
      const worksheet = XLSX.utils.json_to_sheet(exportData);
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Incidents Report');
      // Auto-size columns
      const columnWidths = [
        { wch: 20 }, // Incident Type
        { wch: 15 }, // Date
        { wch: 10 }, // Time
        { wch: 25 }, // Location
        { wch: 15 }, // District
        { wch: 15 }, // Municipality
        { wch: 20 }, // Officer
        { wch: 30 }, // Description
        { wch: 20 }, // Why
        { wch: 20 }, // Action Type
        { wch: 30 }, // Action Description
        { wch: 20 }, // Assigned Officer
        { wch: 15 }, // Action Date
        { wch: 10 }, // Priority
        { wch: 15 }, // Status
        { wch: 30 }, // Follow-up Notes
        { wch: 30 }, // Link
      ];
      worksheet['!cols'] = columnWidths;
      // Generate filename with current date
      const now = new Date();
      const dateStr = now.toISOString().split('T')[0];
      const filename = `Incidents_Report_${dateStr}.xlsx`;
      XLSX.writeFile(workbook, filename);
      alert(`Report exported successfully as ${filename}`);
    } catch (error) {
      console.error('Export error:', error);
      alert('Error exporting report. Please try again.');
    }
  };
  const exportToCSV = () => {
    try {
      const headers = [
        'Incident Type', 'Date', 'Time', 'Location', 'District', 'Municipality',
        'Who', 'Description', 'Why', 'How', 'Action Type', 'Action Description',
        'Assigned Officer', 'Action Date', 'Priority', 'Status', 'Follow-up Notes', 'Link'
      ];
      const csvData = incidents
        .filter(incident => incident.description && 
                           incident.description.trim() !== "" && 
                           incident.description !== "No description available")
        .map(incident => [
        incident.incidentType,
        incident.date,
        incident.time,
        incident.location,
        incident.district,
        incident.municipality,
        incident.officer,
        incident.description,
        incident.why,
        incident.how || '',
        incident.actionType,
        incident.actionDescription,
        incident.assignedOfficer,
        incident.actionDate,
        incident.priority,
        incident.status,
        incident.followUpNotes,
        incident.link
      ]);
      const csvContent = [headers, ...csvData]
        .map(row => row.map(cell => `"${cell || ''}"`).join(','))
        .join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      const now = new Date();
      const dateStr = now.toISOString().split('T')[0];
      const filename = `Incidents_Report_${dateStr}.csv`;
      link.setAttribute('download', filename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      alert(`Report exported successfully as ${filename}`);
    } catch (error) {
      console.error('Export error:', error);
      alert('Error exporting report. Please try again.');
    }
  };
  // Export Summary Insights to PDF
  const exportSummaryToPDF = () => {
    try {
      console.log('Starting Summary PDF export...');
    const insights = generateSummaryInsights(filteredIncidents);
      console.log('Insights generated:', insights);
      const doc = new jsPDF();
      console.log('PDF document created for summary');
      // Page 1: MEMORANDUM Header and Overview
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text('MEMORANDUM', 14, 22);
      // Memorandum details
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      doc.text('FOR: The Provincial Director, Bataan Police Provincial Office', 14, 35);
      doc.text('FROM: PGBxPNP - Crime Analyst', 14, 42);
      doc.text(`DATE: ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`, 14, 49);
      doc.text(`SUBJECT: Crime Hotspots and High-Risk Areas Analysis - ${selectedMonth === "all" ? "All Months" : selectedMonth} ${new Date().getFullYear()}`, 14, 56);
      // Section B: Crime Hotspots and High-Risk Areas
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('B. Crime Hotspots and High-Risk Areas', 14, 75);
      // All 12 municipalities in Bataan
      const allMunicipalities = [
        'Abucay', 'Orani', 'Samal', 'Hermosa', // 1ST DISTRICT
        'Balanga City', 'Pilar', 'Orion', 'Limay', // 2ND DISTRICT
        'Bagac', 'Dinalupihan', 'Mariveles', 'Morong' // 3RD DISTRICT
      ];
      // Municipality hotspot analysis - include all 12 municipalities
      const municipalityCounts = {};
      // Initialize all municipalities with 0 counts
      allMunicipalities.forEach(municipality => {
        municipalityCounts[municipality] = 0;
      });
      // Count incidents for municipalities that have data
      filteredIncidents.forEach(incident => {
        const municipality = incident.municipality || 'Unknown';
        if (municipalityCounts.hasOwnProperty(municipality)) {
          municipalityCounts[municipality]++;
        }
      });
      // Sort municipalities by incident count (including those with 0)
      const sortedMunicipalities = Object.entries(municipalityCounts)
        .sort(([,a], [,b]) => b - a);
      let yPosition = 85;
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('Municipal Hotspot:', 14, yPosition);
      yPosition += 8;
      if (sortedMunicipalities.length > 0) {
        const topMunicipality = sortedMunicipalities[0];
        const percentage = ((topMunicipality[1] / filteredIncidents.length) * 100).toFixed(1);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(`${topMunicipality[0]} is identified as having the highest number of incidents (${topMunicipality[1]}), accounting for approximately ${percentage}% of the total for the province.`, 14, yPosition);
        yPosition += 15;
      }
      // Add page number
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text('Page 1', 190, 280, { align: 'right' });
      // Page 2: Location Analysis Table
      doc.addPage();
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Location Analysis:', 14, 22);
      // Prepare location table data - include all 12 municipalities
      const locationData = allMunicipalities.map(municipality => {
        const count = municipalityCounts[municipality] || 0;
        return [
          municipality,
          count.toString(),
          count > 0 ? 'Various incident types' : 'No incidents recorded'
        ];
      });
      doc.autoTable({
        head: [['Location', 'Number of Incidents', 'Incident Types']],
        body: locationData,
        startY: 35,
        styles: {
          fontSize: 9,
          cellPadding: 3
        },
        headStyles: {
          textColor: 0,
          fontStyle: 'bold'
        },
        margin: { top: 35 }
      });
      // Page 3: Trend & Pattern Analysis
      doc.addPage();
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('3. Trend & Pattern Analysis', 14, 22);
      let analysisY = 35;
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('Dominant Crime Type:', 14, analysisY);
      analysisY += 8;
      const mostCommonType = insights.mostCommonType;
      const mostCommonCount = insights.incidentTypeCounts[mostCommonType] || 0;
      const percentage = ((mostCommonCount / insights.totalIncidents) * 100).toFixed(1);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(`${mostCommonType} is the most prevalent issue with ${mostCommonCount} incidents, accounting for ${percentage}% of all recorded events.`, 14, analysisY);
      analysisY += 20;
      // Add more analysis sections
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('Time of Day Analysis:', 14, analysisY);
      analysisY += 8;
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text('• Afternoon (12:00 PM - 5:59 PM): Highest frequency of police operations', 20, analysisY);
      analysisY += 6;
      doc.text('• Evening/Late Night (6:00 PM - 11:59 PM): Critical for drug operations and vehicular incidents', 20, analysisY);
      analysisY += 15;
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('Root Cause & Contributing Factors:', 14, analysisY);
      analysisY += 8;
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text('• Socioeconomic Factors: Unemployment linked to criminal activities', 20, analysisY);
      analysisY += 6;
      doc.text('• Vehicular Incidents: Human error as primary cause', 20, analysisY);
      analysisY += 6;
      doc.text('• Mental Health: Family problems and depression in suicide cases', 20, analysisY);
      analysisY += 15;
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('Actionable Recommendations:', 14, analysisY);
      analysisY += 8;
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text('• Enhanced Police Visibility and Patrols in hotspot areas', 20, analysisY);
      analysisY += 6;
      doc.text('• Targeted Law Enforcement Operations during high-risk times', 20, analysisY);
      analysisY += 6;
      doc.text('• Technology and Infrastructure improvements', 20, analysisY);
      analysisY += 6;
      doc.text('• Inter-Agency Collaboration for comprehensive solutions', 20, analysisY);
      // Add page numbers
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text('Page 2', 190, 280, { align: 'right' });
      doc.setPage(3);
      doc.text('Page 3', 190, 280, { align: 'right' });
      console.log('Multi-page summary PDF created');
      // Generate filename
      const now = new Date();
      const dateStr = now.toISOString().split('T')[0];
      const filename = `Crime_Hotspots_Analysis_${selectedMonth === "all" ? "All_Months" : selectedMonth}_${new Date().getFullYear()}.pdf`;
      // Show preview window
      const pdfDataUri = doc.output('datauristring');
      const previewWindow = window.open('', '_blank', 'width=800,height=600,scrollbars=yes,resizable=yes');
      previewWindow.document.write(`
        <!DOCTYPE html>
      <html>
        <head>
          <title>PDF Preview - Crime Hotspots Analysis</title>
          <style>
            body { 
              margin: 0;
              padding: 20px;
              font-family: Arial, sans-serif;
              background-color: #f5f5f5;
            }
            .preview-container {
              max-width: 800px;
              margin: 0 auto;
              background: white;
              border-radius: 8px;
              box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
              overflow: hidden;
            }
            .preview-header {
              background: linear-gradient(135deg, #dc2626 0%, #ef4444 100%);
              color: white;
              padding: 20px;
              text-align: center;
            }
            .preview-header h1 {
              margin: 0; 
              font-size: 24px;
            }
            .preview-header p {
              margin: 10px 0 0 0; 
              opacity: 0.9;
            }
            .preview-content {
              padding: 20px;
            }
            .preview-info {
              background: #f8fafc;
              border: 1px solid #e2e8f0;
              border-radius: 6px;
              padding: 15px;
              margin-bottom: 20px;
            }
            .preview-info h3 {
              margin: 0 0 10px 0;
              color: #1e293b;
            }
            .preview-info ul {
              margin: 0;
              padding-left: 20px;
            }
            .preview-info li {
              margin: 5px 0;
              color: #475569;
            }
            .preview-actions {
              display: flex;
              gap: 10px;
              justify-content: center;
              padding: 20px;
              background: #f8fafc;
              border-top: 1px solid #e2e8f0;
            }
            .btn {
              padding: 12px 24px;
              border: none;
              border-radius: 6px;
              font-size: 14px;
              font-weight: 600;
              cursor: pointer;
              transition: all 0.2s ease;
            }
            .btn-primary {
              background: #ef4444;
              color: white;
            }
            .btn-primary:hover {
              background: #dc2626;
            }
            .btn-secondary {
              background: #6b7280;
              color: white;
            }
            .btn-secondary:hover {
              background: #4b5563;
            }
            .btn-danger {
              background: #ef4444;
              color: white;
            }
            .btn-danger:hover {
              background: #dc2626;
            }
            .pdf-embed {
              width: 100%;
              height: 400px;
              border: 1px solid #e2e8f0;
              border-radius: 6px;
            }
          </style>
        </head>
        <body>
          <div class="preview-container">
            <div class="preview-header">
              <h1>📄 PDF Preview</h1>
              <p>Crime Hotspots Analysis - ${selectedMonth === "all" ? "All Months" : selectedMonth} ${new Date().getFullYear()}</p>
            </div>
            <div class="preview-content">
              <div class="preview-info">
                                 <h3>📋 Report Summary</h3>
                 <ul>
                   <li><strong>Total Incidents:</strong> ${filteredIncidents.length}</li>
                   <li><strong>Report Type:</strong> Crime Hotspots Analysis</li>
                   <li><strong>Pages:</strong> 2 pages</li>
                   <li><strong>Municipalities Covered:</strong> All 12 municipalities in Bataan</li>
                   <li><strong>Generated:</strong> ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}</li>
                 </ul>
              </div>
              <h3>📖 PDF Preview</h3>
              <embed src="${pdfDataUri}" type="application/pdf" class="pdf-embed" />
            </div>
            <div class="preview-actions">
              <button class="btn btn-primary" onclick="savePDF()">
                💾 Save PDF
              </button>
              <button class="btn btn-secondary" onclick="printPDF()">
                🖨️ Print
              </button>
              <button class="btn btn-danger" onclick="closePreview()">
                ❌ Close
              </button>
            </div>
          </div>
          <script>
            function savePDF() {
              const link = document.createElement('a');
              link.href = '${pdfDataUri}';
              link.download = '${filename}';
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              alert('PDF saved successfully as ${filename}');
            }
            function printPDF() {
              const printWindow = window.open('${pdfDataUri}', '_blank');
              printWindow.onload = function() {
                printWindow.print();
              };
            }
            function closePreview() {
              window.close();
            }
          </script>
        </body>
        </html>
      `);
             previewWindow.document.close();
       console.log('Summary PDF preview window opened');
     } catch (error) {
       console.error('Error exporting Summary PDF:', error);
       alert(`Error exporting Summary PDF: ${error.message}`);
     }
   };
  // Show PDF Edit Interface
  const showPdfEditInterface = () => {
    // Update memorandum data with current filters
    setPdfReportData(prev => ({
      ...prev,
      memorandum: {
        ...prev.memorandum,
        subject: `Monthly Crime Analysis Report for ${selectedMonth === "all" ? "All Months" : selectedMonth} ${new Date().getFullYear()}`
      }
    }));
    setShowPdfEditModal(true);
  };
  // Preview PDF Report
  const previewPdfReport = () => {
    setShowPdfPreviewModal(true);
  };
  // Export Incidents to PDF (after editing)
  const exportIncidentsToPDF = async () => {
    setIsGeneratingPdf(true);
    try {
      console.log('Starting PDF export...');
      // Filter incidents based on current filters
      const filtered = incidents.filter(incident => {
        // Filter out incidents with "No description available"
        if (!incident.description || 
            incident.description.trim() === "" || 
            incident.description === "No description available") {
          return false;
        }
        // Filter by status if not "all"
        if (filterStatus !== "all" && incident.status !== filterStatus) {
          return false;
        }
        // Filter by month if not "all"
        if (selectedMonth !== "all") {
          const incidentMonth = new Date(incident.date).toLocaleString('en-US', { month: 'long' });
          if (incidentMonth !== selectedMonth) {
            return false;
          }
        }
        // Filter by search term
        if (searchTerm) {
          const searchLower = searchTerm.toLowerCase();
          return (
            incident.description?.toLowerCase().includes(searchLower) ||
            incident.location?.toLowerCase().includes(searchLower) ||
            incident.incidentType?.toLowerCase().includes(searchLower) ||
            incident.municipality?.toLowerCase().includes(searchLower)
          );
        }
        return true;
      });
      console.log('Filtered incidents:', filtered);
      if (!filtered || filtered.length === 0) {
        alert('No incidents found matching the current filters. Please adjust your filters and try again.');
        return;
      }
      // Initialize actual incident types object at the beginning of the function
      let actualIncidentTypes = {};
      // Count actual incident types from the data
      filtered.forEach(incident => {
        const identifiedType = identifyIncidentType(incident.description || incident.incidentType || '');
        actualIncidentTypes[identifiedType] = (actualIncidentTypes[identifiedType] || 0) + 1;
      });
      // Initialize municipality data processing at the beginning of the function
      const municipalityData = {};
      console.log('Processing incidents for municipality data...');
      // Initialize with all municipalities
      const allMunicipalities = [
        'Abucay', 'Orani', 'Samal', 'Hermosa', // 1ST DISTRICT
        'Balanga City', 'Pilar', 'Orion', 'Limay', // 2ND DISTRICT
        'Bagac', 'Dinalupihan', 'Mariveles', 'Morong' // 3RD DISTRICT
      ];
      allMunicipalities.forEach(municipality => {
        municipalityData[municipality] = {
          total: 0,
          types: {},
          vehicular: 0,
          drugRelated: 0,
          carnapping: 0,
          theft: 0,
          robbery: 0,
          homicide: 0,
          physicalInjury: 0,
          illegalFirearms: 0,
          suicide: 0,
          otherLaw: 0,
          policeOps: 0
        };
      });
      // Process incidents for municipality data
      filtered.forEach(incident => {
        try {
          // Priority 1: Try to detect municipality from location first (most reliable)
          let municipality = null;
        if (incident.location) {
            const detectedMunicipalities = detectMunicipalitiesFromLocation(incident.location, allMunicipalities);
            if (detectedMunicipalities.length > 0) {
              municipality = detectedMunicipalities[0]; // Use first detected municipality
              console.log(`Detected municipality from location: ${municipality} for location: "${incident.location}"`);
            }
          }
          // Priority 2: Use municipality field if location detection failed
          if (!municipality) {
            municipality = incident.municipality;
            if (municipality) {
              console.log(`Using municipality field: ${municipality}`);
            }
          }
          // Fallback to 'Unknown' if still no municipality
          municipality = municipality || 'Unknown';
          if (municipality === 'Unknown') {
            console.log(`Could not detect municipality for incident:`, incident);
          }
          if (!municipalityData[municipality]) {
            municipalityData[municipality] = {
              total: 0,
              types: {},
              vehicular: 0,
              drugRelated: 0,
              carnapping: 0,
              theft: 0,
              robbery: 0,
              homicide: 0,
              physicalInjury: 0,
              illegalFirearms: 0,
              suicide: 0,
              otherLaw: 0,
              policeOps: 0
            };
          }
          municipalityData[municipality].total++;
          // Categorize incident using the identifyIncidentType function
          const description = incident.description || '';
          const incidentType = incident.incidentType || '';
          const location = incident.location || '';
          const combinedText = `${description} ${incidentType} ${location}`.trim();
          const identifiedType = identifyIncidentType(combinedText);
          // Store the identified type in municipality data
          municipalityData[municipality].types[identifiedType] = (municipalityData[municipality].types[identifiedType] || 0) + 1;
        } catch (error) {
          console.error('Error processing incident for municipality data:', error, incident);
        }
      });
      // Initialize report text variable at the beginning of the function
      let reportText = '';
      // Update report text with dynamic content
      if (filtered.length > 0) {
      const municipalitiesWithData = Object.entries(municipalityData).filter(([municipality, data]) => data.total > 0).length;
      const totalMunicipalities = allMunicipalities.length;
      const uniqueIncidentTypes = Object.keys(actualIncidentTypes).length;
      const topIncidentTypes = Object.entries(actualIncidentTypes)
            .sort(([,a], [,b]) => b - a)
        .slice(0, 3);
        reportText = `This report provides a comprehensive analysis of ${filtered.length} incidents recorded in the Province of Bataan for ${selectedMonth === "all" ? "the reporting period" : selectedMonth} ${new Date().getFullYear()}. The data has been processed from ${municipalitiesWithData} out of ${totalMunicipalities} municipalities and categorized into ${uniqueIncidentTypes} distinct incident types. `;
        if (topIncidentTypes.length > 0) {
          const topTypesText = topIncidentTypes.map(([type, count]) => `${count} ${type}`).join(', ');
          reportText += `The most common incidents include ${topTypesText}. `;
        }
        reportText += `All entries were reviewed for completeness and accuracy.`;
      } else {
        reportText = `This report provides a comprehensive analysis of ${filtered.length} incidents recorded in the Province of Bataan for ${selectedMonth === "all" ? "the reporting period" : selectedMonth} ${new Date().getFullYear()}. No incidents were recorded during this period. All entries were reviewed for completeness and accuracy.`;
      }
      // Initialize sortedMunicipalities at the beginning of the function
      const sortedMunicipalities = Object.entries(municipalityData)
        .sort(([,a], [,b]) => b.total - a.total)
        .map(([municipality, data]) => {
          // Create breakdown text using actual incident types from the data
          const breakdownParts = [];
          // Use the actual incident types stored in data.types
          Object.entries(data.types).forEach(([type, count]) => {
            if (count > 0) {
              // Format the type name properly
              const formattedType = type.charAt(0).toUpperCase() + type.slice(1);
              breakdownParts.push(`${count} ${formattedType}`);
            }
          });
          const breakdown = breakdownParts.join(', ') || 'No incidents recorded';
        return [
          municipality,
            data.total.toString(),
          breakdown
        ];
      });
      // Create PDF with auto-fit settings
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        lineHeight: 1.5,
        margins: { // Optimized margins for better content fitting
          top: 15,
          bottom: 15,
          left: 15,
          right: 15
        }
      });
      // Enhanced auto-fit helper function to check page overflow and add new pages
      const checkPageOverflow = (yPosition, requiredSpace = 10) => {
        const pageHeight = doc.internal.pageSize.height;
        const bottomMargin = 25; // Bottom margin for page numbers
        const availableSpace = pageHeight - bottomMargin;
        if (yPosition + requiredSpace > availableSpace) {
          doc.addPage();
          return 15; // Reset to top of new page with minimal margin
        }
        return yPosition;
      };
      // Enhanced auto-fit text function that handles overflow with minimal spacing
      const addAutoFitText = (text, x, y, maxWidth, fontSize = 11, lineSpacing = 4) => {
        if (!text || text.trim() === '') {
          return y + lineSpacing;
        }
        doc.setFontSize(fontSize);
        const lines = doc.splitTextToSize(text.trim(), maxWidth);
        let currentY = y;
        lines.forEach((line, index) => {
          // Check for page overflow before adding each line (less aggressive)
          currentY = checkPageOverflow(currentY, lineSpacing + 2);
          doc.text(line, x, currentY);
          currentY += lineSpacing;
        });
        return currentY;
      };
      // Enhanced section header function with minimal spacing
      const addSectionHeader = (text, yPosition, fontSize = 14) => {
        const newY = checkPageOverflow(yPosition, 8);
        doc.setFontSize(fontSize);
        doc.setFont('helvetica', 'bold');
        doc.text(text, leftMargin, newY);
        // Add underline for section header
        doc.setLineWidth(0.2);
        doc.line(leftMargin, newY + 1, doc.internal.pageSize.width - leftMargin, newY + 1);
        return newY + 5; // Return position after header with minimal spacing
      };
      // Enhanced bullet list function with minimal spacing
      const addBulletList = (items, yPosition, fontSize = 10, indent = 15) => {
        let currentY = yPosition;
        items.forEach((item, index) => {
          currentY = checkPageOverflow(currentY, 4);
          // Bullet point
          doc.setFontSize(fontSize);
          doc.setFont('helvetica', 'bold');
          doc.text('•', leftMargin, currentY);
          // Item text
          const itemText = typeof item === 'string' ? item : `${item.title}: ${item.content}`;
          const textX = leftMargin + indent;
          const textWidth = doc.internal.pageSize.width - leftMargin * 2 - indent;
          currentY = addAutoFitText(itemText, textX, currentY, textWidth, fontSize, 4);
          currentY += 1; // Minimal gap between items
        });
        return currentY;
      };
      // Initialize autoTable plugin
      if (typeof autoTable === 'function') {
        autoTable(doc, {
          // Add a dummy table to initialize the plugin
          head: [['']],
          body: [['']]
        });
      } else {
        console.error('autoTable is not a function:', typeof autoTable);
        throw new Error('PDF table plugin not available');
      }
      // Set default line height
      const lineHeight = 7;
      // Page 1: MEMORANDUM Header and Overview - Enhanced Auto-fit format
      const leftMargin = 25; // Increased left margin for better spacing
      const contentMargin = 45; // Increased content margin
      const maxContentWidth = doc.internal.pageSize.width - leftMargin * 2;
      // MEMORANDUM title - bold, uppercase, left-aligned with minimal spacing
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text('MEMORANDUM', leftMargin, 20);
      // Memorandum details with minimal spacing
      let yPos = 30; // Reduced starting position
      // FOR line
      yPos = checkPageOverflow(yPos, 8);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('FOR', leftMargin, yPos);
      doc.text(':', leftMargin + 20, yPos);
      doc.setFont('helvetica', 'normal');
      yPos = addAutoFitText(pdfReportData.memorandum.for, contentMargin, yPos, maxContentWidth - contentMargin, 11, 4);
      yPos += 3; // Reduced spacing between fields
      // FROM line
      yPos = checkPageOverflow(yPos, 8);
      doc.setFont('helvetica', 'bold');
      doc.text('FROM', leftMargin, yPos);
      doc.text(':', leftMargin + 20, yPos);
      doc.setFont('helvetica', 'normal');
      yPos = addAutoFitText(pdfReportData.memorandum.from, contentMargin, yPos, maxContentWidth - contentMargin, 11, 4);
      yPos += 3;
      // DATE line
      yPos = checkPageOverflow(yPos, 8);
      doc.setFont('helvetica', 'bold');
      doc.text('DATE', leftMargin, yPos);
      doc.text(':', leftMargin + 20, yPos);
      doc.setFont('helvetica', 'normal');
      yPos = addAutoFitText(pdfReportData.memorandum.date, contentMargin, yPos, maxContentWidth - contentMargin, 11, 4);
      yPos += 3;
      // SUBJECT line
      yPos = checkPageOverflow(yPos, 8);
      doc.setFont('helvetica', 'bold');
      doc.text('SUBJECT', leftMargin, yPos);
      doc.text(':', leftMargin + 20, yPos);
      doc.setFont('helvetica', 'normal');
      yPos = addAutoFitText(pdfReportData.memorandum.subject, contentMargin, yPos, maxContentWidth - contentMargin, 11, 4);
      yPos += 6; // Reduced spacing before custom notes
      // Add custom notes if provided
      if (pdfReportData.customNotes && pdfReportData.customNotes.trim()) {
        yPos = checkPageOverflow(yPos, 10);
        yPos = addAutoFitText(pdfReportData.customNotes, leftMargin, yPos, maxContentWidth, 11, 5);
        yPos += 5; // Minimal spacing after custom notes
      }
      // Section 1: Data Cleaning & Categorization
      if (pdfReportData.includeSections.dataCleaning) {
        yPos = addSectionHeader('1. Data Cleaning & Categorization', yPos + 5);
        doc.setFontSize(11);
        doc.setFont('helvetica', 'normal');
        // Main content - Dynamic based on actual data
        yPos = addAutoFitText(reportText, leftMargin, yPos, maxContentWidth, 11, 5);
        // Incident categorization based on actual data
        yPos += 8;
        yPos = checkPageOverflow(yPos, 15);
        doc.setFont('helvetica', 'bold');
        doc.text('The incidents are categorized as follows:', leftMargin, yPos);
        // Show actual incident types found in the data
        yPos += 6;
        const subIndent = leftMargin + 15;
      if (Object.keys(actualIncidentTypes).length > 0) {
        // Categorize into Index and Non-Index crimes
        const indexCrimes = ['Murder', 'Homicide', 'Physical Injury', 'Rape', 'Robbery', 'Theft', 'Carnapping'];
        const nonIndexCrimes = ['Drug-related', 'Traffic Accident', 'Traffic Violation', 'Suicide', 'Illegal Firearms', 'Police Operation'];
        // Index Crimes
      doc.setFont('helvetica', 'bold');
        doc.text('• Index Crimes:', leftMargin, yPos);
        yPos += lineHeight;
        const indexCrimeTypes = Object.entries(actualIncidentTypes)
          .filter(([type]) => indexCrimes.some(crime => type.toLowerCase().includes(crime.toLowerCase())))
          .sort(([,a], [,b]) => b - a);
        if (indexCrimeTypes.length > 0) {
          indexCrimeTypes.forEach(([type, count]) => {
            yPos = checkPageOverflow(yPos, 8);
            const text = `  - ${type}: ${count} incident${count !== 1 ? 's' : ''}`;
            yPos = addAutoFitText(text, subIndent, yPos, doc.internal.pageSize.width - subIndent - leftMargin, 10, 5);
            yPos += 1; // Minimal gap between items
          });
        } else {
          yPos = checkPageOverflow(yPos, 8);
          const noIndexText = `  - No index crimes recorded`;
          yPos = addAutoFitText(noIndexText, subIndent, yPos, doc.internal.pageSize.width - subIndent - leftMargin, 10, 5);
        }
        yPos += 5; // Minimal spacing between categories
        yPos = checkPageOverflow(yPos, 10);
        // Non-Index Crimes & Other Incidents
        doc.setFont('helvetica', 'bold');
        doc.text('• Non-Index Crimes & Other Incidents:', leftMargin, yPos);
        yPos += 5;
        const nonIndexCrimeTypes = Object.entries(actualIncidentTypes)
          .filter(([type]) => nonIndexCrimes.some(crime => type.toLowerCase().includes(crime.toLowerCase())))
          .sort(([,a], [,b]) => b - a);
        if (nonIndexCrimeTypes.length > 0) {
          nonIndexCrimeTypes.forEach(([type, count]) => {
            yPos = checkPageOverflow(yPos, 8);
            const text = `  - ${type}: ${count} incident${count !== 1 ? 's' : ''}`;
            yPos = addAutoFitText(text, subIndent, yPos, doc.internal.pageSize.width - subIndent - leftMargin, 10, 5);
            yPos += 1; // Minimal gap between items
          });
        } else {
          yPos = checkPageOverflow(yPos, 8);
          const noNonIndexText = `  - No non-index crimes recorded`;
          yPos = addAutoFitText(noNonIndexText, subIndent, yPos, doc.internal.pageSize.width - subIndent - leftMargin, 10, 5);
        }
        // Other incidents not categorized
        const otherTypes = Object.entries(actualIncidentTypes)
          .filter(([type]) => !indexCrimes.some(crime => type.toLowerCase().includes(crime.toLowerCase())) && 
                               !nonIndexCrimes.some(crime => type.toLowerCase().includes(crime.toLowerCase())))
          .sort(([,a], [,b]) => b - a);
        if (otherTypes.length > 0) {
          yPos += 5; // Minimal spacing
          yPos = checkPageOverflow(yPos, 10);
          doc.setFont('helvetica', 'bold');
          doc.text('• Other Incidents:', leftMargin, yPos);
          yPos += 5;
          otherTypes.forEach(([type, count]) => {
            yPos = checkPageOverflow(yPos, 8);
            const text = `  - ${type}: ${count} incident${count !== 1 ? 's' : ''}`;
            yPos = addAutoFitText(text, subIndent, yPos, doc.internal.pageSize.width - subIndent - leftMargin, 10, 5);
            yPos += 1; // Minimal gap between items
          });
        }
      } else {
        const noIncidentsText = `• No incidents were recorded in the provided dataset for ${selectedMonth === "all" ? "the reporting period" : selectedMonth} ${new Date().getFullYear()}.`;
        yPos = addAutoFitText(noIncidentsText, subIndent, yPos, doc.internal.pageSize.width - subIndent - leftMargin, 10, 6);
      }
      } // End of Section 1 conditional
      // Section 2: Summary Generation
      if (pdfReportData.includeSections.summaryGeneration) {
        yPos = addSectionHeader('2. Summary Generation', yPos + 5);
      // Create table headers
      const headers = [['Municipality/City', 'Total Incidents', 'Breakdown']];
      // Now generate dynamic content for Data Cleaning section
      const municipalitiesWithData = Object.entries(municipalityData).filter(([municipality, data]) => data.total > 0).length;
      const totalMunicipalities = allMunicipalities.length;
      // Use the reportText and sortedMunicipalities already defined at the beginning of the function
      // Debug: Log all municipalities and their data
      console.log('All municipalities data:', municipalityData);
      console.log('Sorted municipalities for table:', sortedMunicipalities);
      console.log('Total municipalities in table:', sortedMunicipalities.length);
      // Debug: Show sample incidents to understand the data structure
      console.log('Sample incidents for debugging:', filtered.slice(0, 3));
      console.log('Total incidents being processed:', filtered.length);
      // Generate and display dynamic summary content
      const generateDynamicSummary = () => {
        const summary = [];
        // A. Crime Distribution by Municipality/City
        const municipalitiesWithIncidents = Object.entries(municipalityData).filter(([municipality, data]) => data.total > 0);
        const totalIncidents = filtered.length;
        if (municipalitiesWithIncidents.length > 0) {
          const topMunicipality = municipalitiesWithIncidents[0];
          const percentage = totalIncidents > 0 ? ((topMunicipality[1].total / totalIncidents) * 100).toFixed(1) : 0;
          summary.push({
            title: 'A. Crime Distribution by Municipality/City:',
            content: [
              `A total of ${totalIncidents} incidents were recorded across ${municipalitiesWithIncidents.length} municipalities.`,
              `${topMunicipality[0]} recorded the highest number of incidents (${topMunicipality[1].total}), representing ${percentage}% of the total.`,
              `The data shows varying incident patterns across different municipalities, with some areas requiring increased attention.`
            ]
          });
        } else {
          summary.push({
            title: 'A. Crime Distribution by Municipality/City:',
            content: [
              `No incidents were recorded during the reporting period.`,
              `All municipalities showed zero incident counts.`
            ]
          });
        }
        return summary;
      };
      // Display dynamic summary
      const dynamicSummary = generateDynamicSummary();
      dynamicSummary.forEach((section, index) => {
        yPos = checkPageOverflow(yPos, 15);
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text(section.title, leftMargin, yPos);
        doc.setFont('helvetica', 'normal');
        yPos += 8;
        section.content.forEach(content => {
           yPos = addAutoFitText(content, leftMargin, yPos, doc.internal.pageSize.width - leftMargin * 2, 11, 5);
           yPos += 3; // Small gap between content items
        });
         yPos += 8; // Minimal spacing between sections
      });
             // Add table with enhanced spacing and overflow protection
      console.log('Generating table with data:', { headers, sortedMunicipalities });
      try {
        // Check if we have enough space for the table
        const estimatedTableHeight = (sortedMunicipalities.length + 1) * 12; // Rough estimate
        yPos = checkPageOverflow(yPos, estimatedTableHeight);
        let finalY = yPos;
        autoTable(doc, {
          head: headers,
          body: sortedMunicipalities,
          startY: yPos + 5, // Minimal space before table
          styles: {
            fontSize: 9,
            cellPadding: 3, // Reduced cell padding
            lineWidth: 0.1,
            overflow: 'linebreak' // Prevent text overflow
          },
          columnStyles: {
            0: { cellWidth: 50, fontStyle: 'bold' },
            1: { cellWidth: 30, halign: 'center' },
            2: { cellWidth: 'auto', cellMinWidth: 80 }
          },
          headStyles: {
            fontSize: 10,
            fontStyle: 'bold',
            halign: 'center',
            fillColor: [70, 130, 180], // Add header background color
            textColor: [255, 255, 255] // White text for header
          },
          alternateRowStyles: {
            fillColor: [248, 249, 250] // Alternate row colors
          },
          margin: { left: leftMargin, right: leftMargin }, // Use consistent margins
          didDrawCell: function(data) {
            // Update finalY to track the bottom of the table
            if (data.row.index === data.table.body.length - 1 && 
                data.column.index === data.table.columns.length - 1) {
              finalY = data.cell.y + data.cell.height;
            }
          },
          didDrawPage: function(data) {
            // Page numbers are handled globally at the end
          }
        });
        // Update yPos to after table with minimal spacing
        yPos = finalY + 8; // Minimal spacing after table
      } catch (tableError) {
        console.error('Error generating table:', tableError);
        throw new Error('Failed to generate incident table: ' + tableError.message);
      }
      // B. Crime Hotspots and High-Risk Areas
      yPos = checkPageOverflow(yPos, 10);
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('B. Crime Hotspots and High-Risk Areas:', leftMargin, yPos);
      yPos += 5;
      // Generate dynamic crime hotspots content
      const generateDynamicHotspots = () => {
        const hotspots = [];
        if (sortedMunicipalities.length > 0) {
          const topMunicipality = sortedMunicipalities[0];
          const percentage = filtered.length > 0 ? ((parseInt(topMunicipality[1]) / filtered.length) * 100).toFixed(1) : 0;
          // Municipal Hotspot
          hotspots.push({
            title: 'Municipal Hotspot:',
            content: `${topMunicipality[0]} recorded the highest number of incidents (${topMunicipality[1]}), representing approximately ${percentage}% of the total for the province.`
          });
          // City Hotspot
          const cityData = sortedMunicipalities.find(([municipality]) => municipality.toLowerCase().includes('city'));
          if (cityData && cityData[0] !== topMunicipality[0]) {
            hotspots.push({
              title: 'City Hotspot:',
              content: `${cityData[0]} follows with ${cityData[1]} incidents.`
            });
          }
          // Highway Concerns - only if there are traffic incidents
          const trafficIncidents = actualIncidentTypes['Traffic Accident'] || actualIncidentTypes['Traffic Violation'] || 0;
          if (trafficIncidents > 0) {
            hotspots.push({
              title: 'Highway Concerns:',
              content: `A significant number of vehicular incidents (${trafficIncidents}) occurred along major thoroughfares.`,
              subItems: [
                'Roman Superhighway (Orion, Limay, Mariveles)',
                'Olongapo-Gapan Road (Dinalupihan)',
                'MacArthur Highway (Orani)'
              ]
            });
          }
          // Barangay Hotspots - only if there are multiple municipalities with incidents
          if (sortedMunicipalities.length > 1) {
            const topMunicipalities = sortedMunicipalities.slice(0, 3);
            hotspots.push({
              title: 'Barangay Hotspots:',
              content: `Incidents are concentrated in the following municipalities:`,
              subItems: topMunicipalities.map(([municipality, count]) => 
                `${municipality}: ${count} incidents`
              )
            });
          }
        } else {
          hotspots.push({
            title: 'No Hotspots Identified:',
            content: 'No incidents were recorded during this period, therefore no crime hotspots were identified.'
          });
        }
        return hotspots;
      };
      // Display dynamic hotspots
      const dynamicHotspots = generateDynamicHotspots();
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      
      dynamicHotspots.forEach((hotspot, index) => {
        // Check for page overflow before each hotspot section (less aggressive)
        yPos = checkPageOverflow(yPos, 8);
        
        // Add the hotspot title and content
        const text = `${hotspot.title} ${hotspot.content}`;
        yPos = addAutoFitText(text, leftMargin, yPos, doc.internal.pageSize.width - leftMargin * 2, 10, 4);
        yPos += 2;
        
        // Add sub-items if they exist
        if (hotspot.subItems) {
          hotspot.subItems.forEach(item => {
            // Check for page overflow before each sub-item (less aggressive)
            yPos = checkPageOverflow(yPos, 6);
            yPos = addAutoFitText(`• ${item}`, leftMargin + 10, yPos, doc.internal.pageSize.width - leftMargin * 2 - 10, 10, 4);
            yPos += 1;
          });
          yPos += 2;
        }
      });
      } // End of Section 2 conditional
      // Continue with Trend & Pattern Analysis (let it flow naturally)
      yPos += 3; // Minimal spacing before next section
      // 3. Trend & Pattern Analysis
      if (pdfReportData.includeSections.trendAnalysis) {
        yPos = addSectionHeader('3. Trend & Pattern Analysis', yPos);
      // Generate dynamic trend analysis
      const generateDynamicTrendAnalysis = (incidentTypes) => {
        const trends = [];
        // Dominant Crime Type
        const topIncidentTypes = Object.entries(incidentTypes)
          .sort(([,a], [,b]) => b - a)
          .slice(0, 2);
        if (topIncidentTypes.length > 0) {
          const totalIncidents = filtered.length;
          const topType = topIncidentTypes[0];
          if (topIncidentTypes.length >= 2) {
            // If we have at least 2 incident types
            const secondType = topIncidentTypes[1];
          const topPercentage = totalIncidents > 0 ? ((topType[1] / totalIncidents) * 100).toFixed(1) : 0;
          const secondPercentage = totalIncidents > 0 ? ((secondType[1] / totalIncidents) * 100).toFixed(1) : 0;
          trends.push({
            title: 'Dominant Crime Type:',
            content: `${topType[0]} and ${secondType[0]} are the most prevalent issues, with ${topType[1]} and ${secondType[1]} incidents respectively. Together, they account for ${(parseFloat(topPercentage) + parseFloat(secondPercentage)).toFixed(1)}% of all recorded events.`
          });
          } else {
            // If we only have 1 incident type
            const topPercentage = totalIncidents > 0 ? ((topType[1] / totalIncidents) * 100).toFixed(1) : 0;
            trends.push({
              title: 'Dominant Crime Type:',
              content: `${topType[0]} is the most prevalent issue, with ${topType[1]} incidents recorded, accounting for ${topPercentage}% of all recorded events.`
            });
          }
        }
        // Time of Day Analysis - analyze actual incident times if available
        const timeAnalysis = [];
        const morningIncidents = filtered.filter(incident => {
          const time = incident.time || '';
          return time.includes('AM') || (time.includes(':') && parseInt(time.split(':')[0]) < 12);
        }).length;
        const afternoonIncidents = filtered.filter(incident => {
          const time = incident.time || '';
          return time.includes('PM') && !time.includes('12') || (time.includes(':') && parseInt(time.split(':')[0]) >= 12 && parseInt(time.split(':')[0]) < 18);
        }).length;
        const eveningIncidents = filtered.filter(incident => {
          const time = incident.time || '';
          return time.includes('PM') && time.includes('12') || (time.includes(':') && parseInt(time.split(':')[0]) >= 18);
        }).length;
        if (morningIncidents > 0 || afternoonIncidents > 0 || eveningIncidents > 0) {
          const peakTime = Math.max(morningIncidents, afternoonIncidents, eveningIncidents);
          let peakPeriod = '';
          if (peakTime === morningIncidents) peakPeriod = 'Morning (6:00 AM - 11:59 AM)';
          else if (peakTime === afternoonIncidents) peakPeriod = 'Afternoon (12:00 PM - 5:59 PM)';
          else peakPeriod = 'Evening/Late Night (6:00 PM - 11:59 PM)';
          trends.push({
            title: 'Time of Day Analysis:',
            content: `${peakPeriod} shows the highest frequency with ${peakTime} incidents.`,
            subItems: [
              `Morning (6:00 AM - 11:59 AM): ${morningIncidents} incidents`,
              `Afternoon (12:00 PM - 5:59 PM): ${afternoonIncidents} incidents`,
              `Evening/Late Night (6:00 PM - 11:59 PM): ${eveningIncidents} incidents`
            ]
          });
        }
        // Modus Operandi - based on actual incident types
        const modusOperandi = [];
        if (incidentTypes['Theft'] > 0) {
          modusOperandi.push(`Theft: ${incidentTypes['Theft']} incidents recorded, indicating a need for vigilance in commercial and private spaces.`);
        }
        if (incidentTypes['Drug-related'] > 0) {
          modusOperandi.push(`Drug Operations: ${incidentTypes['Drug-related']} drug-related incidents, primarily proactive buy-bust operations.`);
        }
        if (incidentTypes['Traffic Accident'] > 0) {
          modusOperandi.push(`Traffic Incidents: ${incidentTypes['Traffic Accident']} vehicular incidents, primarily due to human error.`);
        }
        if (modusOperandi.length > 0) {
          trends.push({
            title: 'Modus Operandi:',
            content: 'Analysis of incident patterns reveals the following operational methods:',
            subItems: modusOperandi
          });
        }
        return trends;
      };
      // Display dynamic trend analysis
      const dynamicTrends = generateDynamicTrendAnalysis(actualIncidentTypes);
          doc.setFontSize(10);
          doc.setFont('helvetica', 'normal');
      dynamicTrends.forEach((trend, index) => {
        // Check for page overflow before each trend
        yPos = checkPageOverflow(yPos, 15);
        // Add bullet point and bold header
        doc.setFont('helvetica', 'bold');
        doc.text(`• ${trend.title}`, leftMargin, yPos);
        yPos += 5;
        // Add content in normal font with minimal spacing
        doc.setFont('helvetica', 'normal');
        yPos = addAutoFitText(trend.content, leftMargin + 10, yPos, doc.internal.pageSize.width - leftMargin * 2 - 10, 10, 5);
        yPos += 5; // Minimal spacing between trends
        if (trend.subItems) {
          trend.subItems.forEach(item => {
            yPos = addAutoFitText(`• ${item}`, leftMargin + 15, yPos, doc.internal.pageSize.width - leftMargin * 2 - 15, 10, 5);
            yPos += 2; // Minimal gap between sub-items
          });
          yPos += 3;
        }
      });
      } // End of Section 3 conditional
      yPos += 8;
      // 4. Root Cause & Contributing Factors (Page 3)
      if (pdfReportData.includeSections.rootCauses) {
        yPos = addSectionHeader('4. Root Cause & Contributing Factors', yPos + 5);
      // Generate dynamic root cause analysis
      const generateDynamicRootCauses = (incidentTypes) => {
        const rootCauses = [];
        // Socioeconomic Factors - if there are theft, robbery, or drug incidents
        const socioeconomicCrimes = (incidentTypes['Theft'] || 0) + (incidentTypes['Robbery'] || 0) + (incidentTypes['Drug-related'] || 0);
        if (socioeconomicCrimes > 0) {
          rootCauses.push({
            title: 'Socioeconomic Factors:',
            content: `Analysis of ${socioeconomicCrimes} incidents (Theft, Robbery, Drug Offenses) suggests potential links between economic factors and criminal activities.`
          });
        }
        // Vehicular Incidents
        const trafficIncidents = (incidentTypes['Traffic Accident'] || 0) + (incidentTypes['Traffic Violation'] || 0);
        if (trafficIncidents > 0) {
          rootCauses.push({
            title: 'Vehicular Incidents:',
            content: `${trafficIncidents} traffic-related incidents were recorded, with human error being the primary contributing factor.`
          });
        }
        // Mental Health - if there are suicide incidents
        if (incidentTypes['Suicide'] > 0) {
          rootCauses.push({
            title: 'Mental Health:',
            content: `${incidentTypes['Suicide']} suicide incidents were recorded, highlighting underlying public health issues requiring multi-agency response.`
          });
        }
        // Firearms Control - if there are illegal firearms incidents
        if (incidentTypes['Illegal Firearms'] > 0) {
          rootCauses.push({
            title: 'Firearms Control:',
            content: `${incidentTypes['Illegal Firearms']} incidents involving illegal firearms were recorded, primarily linked to drug trade operations.`
          });
        }
        // General patterns
        if (filtered.length > 0) {
          rootCauses.push({
            title: 'General Contributing Factors:',
            content: `Analysis of ${filtered.length} total incidents reveals patterns in contributing factors across different incident types.`
          });
        }
        return rootCauses;
      };
      // Display dynamic root causes
      const dynamicRootCauses = generateDynamicRootCauses(actualIncidentTypes);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      dynamicRootCauses.forEach((cause, index) => {
        // Check for page overflow before each cause
        yPos = checkPageOverflow(yPos, 15);
        // Add bullet point and bold header
        doc.setFont('helvetica', 'bold');
        doc.text(`• ${cause.title}`, leftMargin, yPos);
        yPos += 5;
        // Add content in normal font with minimal spacing
        doc.setFont('helvetica', 'normal');
        yPos = addAutoFitText(cause.content, leftMargin + 10, yPos, doc.internal.pageSize.width - leftMargin * 2 - 10, 10, 5);
        yPos += 5; // Minimal spacing between causes
      });
      } // End of Section 4 conditional
      yPos += 15;
      // 5. Actionable Recommendations (Page 3)
      if (pdfReportData.includeSections.recommendations) {
        yPos = addSectionHeader('5. Actionable Recommendations', yPos + 5);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      // Generate dynamic recommendations based on actual data
      const generateDynamicRecommendations = () => {
        const recommendations = [];
        // Get top municipalities with incidents
        const topMunicipalities = Object.entries(municipalityData)
          .filter(([municipality, data]) => data.total > 0)
          .sort(([,a], [,b]) => b.total - a.total)
          .slice(0, 3);
        // Get incident type analysis
        const incidentTypeCounts = {};
        filtered.forEach(incident => {
          const type = identifyIncidentType(incident.description || incident.incidentType || '');
          incidentTypeCounts[type] = (incidentTypeCounts[type] || 0) + 1;
        });
        const topIncidentTypes = Object.entries(incidentTypeCounts)
          .sort(([,a], [,b]) => b - a)
          .slice(0, 3);
        // Enhanced Police Visibility and Patrols
        if (topMunicipalities.length > 0) {
          const municipalityNames = topMunicipalities.map(([name]) => name).join(', ');
          recommendations.push({
            title: 'Enhanced Police Visibility and Patrols:',
            content: [
              `• ${municipalityNames}: Allocate additional patrol resources to these municipalities with the highest incident rates.`,
              `• Focus on barangay hotspots identified in the analysis.`,
              `• Increase patrol visibility during peak incident hours.`
            ]
          });
        }
        // Targeted Law Enforcement Operations
        if (topIncidentTypes.length > 0) {
          const drugRelated = incidentTypeCounts['Drug-related'] || 0;
          const trafficRelated = (incidentTypeCounts['Traffic Violation'] || 0) + (incidentTypeCounts['Traffic Accident'] || 0);
          const theftRelated = incidentTypeCounts['Theft'] || 0;
          const operations = [];
          if (drugRelated > 0) {
            operations.push(`Continue proactive anti-drug operations in areas with ${drugRelated} drug-related incidents`);
          }
          if (trafficRelated > 0) {
            operations.push(`Enhance traffic enforcement with ${trafficRelated} traffic-related incidents recorded`);
          }
          if (theftRelated > 0) {
            operations.push(`Strengthen anti-theft measures with ${theftRelated} theft incidents reported`);
          }
          if (operations.length > 0) {
            recommendations.push({
              title: 'Targeted Law Enforcement Operations:',
              content: operations.map(op => `• ${op}.`)
            });
          }
        }
        // Technology and Infrastructure
        const hasTrafficIncidents = (incidentTypeCounts['Traffic Accident'] || 0) > 0;
        const hasTheftIncidents = (incidentTypeCounts['Theft'] || 0) > 0;
        if (hasTrafficIncidents || hasTheftIncidents) {
          const techRecommendations = [];
          if (hasTrafficIncidents) {
            techRecommendations.push('Install additional CCTVs along accident-prone highway stretches');
          }
          if (hasTheftIncidents) {
            techRecommendations.push('Deploy surveillance cameras in commercial areas and public markets');
          }
          recommendations.push({
            title: 'Technology and Infrastructure:',
            content: techRecommendations.map(rec => `• ${rec}.`)
          });
        }
        // Inter-Agency Collaboration
        const hasDrugIncidents = (incidentTypeCounts['Drug-related'] || 0) > 0;
        const hasSuicideIncidents = (incidentTypeCounts['Suicide'] || 0) > 0;
        const hasTrafficIncidents2 = (incidentTypeCounts['Traffic Accident'] || 0) > 0;
        const collaborations = [];
        if (hasDrugIncidents) {
          collaborations.push('LGU/DSWD: Address socioeconomic factors linked to drug-related incidents');
        }
        if (hasSuicideIncidents) {
          collaborations.push('Provincial Health Office: Implement mental health awareness and suicide prevention programs');
        }
        if (hasTrafficIncidents2) {
          collaborations.push('LTO/DPWH: Conduct road safety engineering interventions in high-incident areas');
        }
        if (collaborations.length > 0) {
          recommendations.push({
            title: 'Inter-Agency Collaboration:',
            content: collaborations.map(collab => `• ${collab}.`)
          });
        }
        return recommendations;
      };
      // Generate and display dynamic recommendations
      const dynamicRecommendations = generateDynamicRecommendations();
      if (dynamicRecommendations.length > 0) {
        dynamicRecommendations.forEach((recommendation, index) => {
          // Add section title
          doc.setFont('helvetica', 'bold');
          doc.text(recommendation.title, leftMargin, yPos);
          yPos += 7;
          // Add content
          doc.setFont('helvetica', 'normal');
          recommendation.content.forEach(content => {
            const lines = doc.splitTextToSize(content, doc.internal.pageSize.width - leftMargin * 2);
            doc.text(lines, leftMargin + 10, yPos);
            yPos += lines.length * 5;
          });
          yPos += 10; // Add space between sections
          // Add page break after "Enhanced Police Visibility and Patrols" to move remaining sections to page 4
          if (recommendation.title === 'Enhanced Police Visibility and Patrols:') {
            doc.addPage();
            yPos = 20;
          }
        });
      } else {
        // Fallback if no data available
        doc.text('• Continue current law enforcement operations and community engagement programs.', leftMargin + 10, yPos);
        yPos += 7;
        doc.text('• Maintain regular patrols and police visibility in all municipalities.', leftMargin + 10, yPos);
        yPos += 7;
        doc.text('• Strengthen inter-agency coordination for comprehensive crime prevention.', leftMargin + 10, yPos);
        yPos += 15;
      }
      } // End of Section 5 conditional
      // Insert Risk Forecasting immediately after Recommendations
      if (pdfReportData.includeSections.riskForecasting) {
        // Start new page if near bottom
        yPos = checkPageOverflow(yPos, 40);
        yPos = addSectionHeader('6. Risk Forecasting', yPos + 5);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        const generateRiskForecasting = () => {
          const items = [];
          // 1) Municipality risk outlook based on recent counts
          const muniEntries = Object.entries(municipalityData)
            .filter(([, data]) => (data.total || 0) > 0)
            .sort(([, a], [, b]) => (b.total || 0) - (a.total || 0))
            .slice(0, 3);
          if (muniEntries.length > 0) {
            const list = muniEntries.map(([name, data]) => `${name} (${data.total})`).join(', ');
            items.push({
              title: 'High-Risk Municipalities (Next 30 Days):',
              content: `Based on recent incident density, the following areas may require proactive attention: ${list}.`
            });
          }
          // 2) Incident type risk outlook
          const typeEntries = Object.entries(actualIncidentTypes)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 3);
          if (typeEntries.length > 0) {
            const list = typeEntries.map(([type, count]) => `${type} (${count})`).join(', ');
            items.push({
              title: 'Likely Incident Types:',
              content: `The following incident types are likely to remain elevated given recent patterns: ${list}.`
            });
          }
          // 3) Temporal risk window
          const morning = filtered.filter(i => (i.time || '').toLowerCase().includes('am')).length;
          const night = filtered.filter(i => (i.time || '').toLowerCase().includes('pm')).length;
          if (morning + night > 0) {
            const peak = morning >= night ? 'morning hours (6:00 AM - 12:00 NN)' : 'evening hours (6:00 PM - 12:00 MN)';
            items.push({
              title: 'Peak Risk Window:',
              content: `Historical data suggests higher occurrence during ${peak}. Schedule patrols accordingly.`
            });
          }
          // 4) Seasonality hint (if selectedMonth == all)
          if (selectedMonth === 'all') {
            items.push({
              title: 'Seasonality Considerations:',
              content: 'Expect fluctuations around holidays, weekends, and local events; plan surge deployments and checkpoint operations.'
            });
          }
          if (items.length === 0) {
            items.push({ title: 'Risk Outlook:', content: 'No sufficient signals for forecasting. Maintain baseline operations.' });
          }
          return items;
        };
        const riskItems = generateRiskForecasting();
        riskItems.forEach((rf) => {
          yPos = checkPageOverflow(yPos, 15);
          doc.setFont('helvetica', 'bold');
          doc.text(`• ${rf.title}`, leftMargin, yPos);
          yPos += 6;
          doc.setFont('helvetica', 'normal');
          yPos = addAutoFitText(rf.content, leftMargin + 10, yPos, doc.internal.pageSize.width - leftMargin * 2 - 10, 10, 5);
          yPos += 6;
        });
      }
      // Add page numbers and headers to all pages
      const totalPages = doc.internal.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        // Add page number at bottom
        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        doc.text(`Page ${i} of ${totalPages}`, doc.internal.pageSize.width - 25, doc.internal.pageSize.height - 15, { align: 'right' });
      }
      // Generate filename and save
      const filename = `Crime_Analysis_Report_${selectedMonth === "all" ? "All_Months" : selectedMonth}_${new Date().getFullYear()}.pdf`;
      try {
        doc.save(filename);
        console.log('PDF generated successfully:', filename);
        // Show success message
        const successMessage = `PDF Report generated successfully!\n\nFilename: ${filename}\nTotal Pages: ${totalPages}\nSections Included: ${Object.keys(pdfReportData.includeSections).filter(key => pdfReportData.includeSections[key]).length}\nTotal Incidents: ${filtered.length}`;
        alert(successMessage);
      } catch (saveError) {
        console.error('Error saving PDF:', saveError);
        alert('Error saving PDF file. Please check your browser settings and try again.');
      }
    } catch (error) {
      console.error('Error generating PDF:', error);
      // More detailed error handling
      let errorMessage = 'Error generating PDF report. ';
      if (error.message.includes('autoTable')) {
        errorMessage += 'Table plugin not available. Please refresh the page and try again.';
      } else if (error.message.includes('memory')) {
        errorMessage += 'Document too large. Please reduce the number of incidents or sections.';
      } else if (error.message.includes('font')) {
        errorMessage += 'Font loading error. Please refresh the page and try again.';
      } else {
        errorMessage += 'Please try again or contact support if the problem persists.';
      }
      alert(errorMessage);
    } finally {
      setIsGeneratingPdf(false);
    }
  }; // End of exportIncidentsToPDF function
  // Generate summary insights
  const generateSummaryInsights = (filteredData = incidents) => {
    // Function to assign district based on municipality
    const assignDistrictByMunicipality = (municipality) => {
      const districtMap = {
        'Abucay': '1ST DISTRICT',
        'Orani': '1ST DISTRICT', 
        'Samal': '1ST DISTRICT',
        'Hermosa': '1ST DISTRICT',
        'Balanga City': '2ND DISTRICT',
        'Pilar': '2ND DISTRICT',
        'Orion': '2ND DISTRICT', 
        'Limay': '2ND DISTRICT',
        'Bagac': '3RD DISTRICT',
        'Dinalupihan': '3RD DISTRICT',
        'Mariveles': '3RD DISTRICT',
        'Morong': '3RD DISTRICT'
      };
      return districtMap[municipality] || 'UNKNOWN';
    };
    const totalIncidents = filteredData.length;
    const completedIncidents = filteredData.filter(incident => 
      incident.status === 'Completed' || 
      incident.status === 'completed' || 
      incident.status === 'COMPLETED'
    ).length;
    const actionTakenIncidents = filteredData.filter(incident => 
      incident.actionType && incident.actionType.trim() !== ""
    ).length;
    const underInvestigation = filteredData.filter(incident => 
      incident.status === 'Under Investigation' || 
      incident.status === 'under investigation' || 
      incident.status === 'UNDER INVESTIGATION' ||
      incident.status === 'Under investigation'
    ).length;
    const drugsIncidents = filteredData.filter(incident => 
      incident.incidentType === 'Drug-related'
    ).length;
    const othersIncidents = filteredData.filter(incident => 
      incident.incidentType !== 'Drug-related' && 
      incident.incidentType !== 'Theft' && 
      incident.incidentType !== 'Assault' && 
      incident.incidentType !== 'Traffic Violation' && 
      incident.incidentType !== 'Vandalism' && 
      incident.incidentType !== 'Fraud' && 
      incident.incidentType !== 'Domestic Violence' && 
      incident.incidentType !== 'Public Disturbance' && 
      incident.incidentType !== 'Property Damage' && 
      incident.incidentType !== 'Missing Person' && 
      incident.incidentType !== 'Suspicious Activity' && 
      incident.incidentType !== 'Environmental Violation' && 
      incident.incidentType !== 'Animal Control' && 
      incident.incidentType !== 'Fire Safety' && 
      incident.incidentType !== 'Emergency Response' && 
      incident.incidentType !== 'Other'
    ).length;
    const accidentsIncidents = filteredData.filter(incident => 
      incident.incidentType === 'Traffic Accident' || 
      incident.incidentType === 'Work Accident' || 
      incident.incidentType === 'Accident' ||
      incident.description?.toLowerCase().includes('accident') ||
      incident.description?.toLowerCase().includes('crash') ||
      incident.description?.toLowerCase().includes('collision')
    ).length;
    const trafficAccidents = filteredData.filter(incident => 
      incident.incidentType === 'Traffic Accident' || 
      incident.incidentType === 'Traffic Violation' ||
      incident.description?.toLowerCase().includes('traffic') && (
        incident.description?.toLowerCase().includes('accident') ||
        incident.description?.toLowerCase().includes('crash') ||
        incident.description?.toLowerCase().includes('collision')
      )
    ).length;
    const workAccidents = filteredData.filter(incident => 
      incident.incidentType === 'Work Accident' ||
      incident.description?.toLowerCase().includes('work') && (
        incident.description?.toLowerCase().includes('accident') ||
        incident.description?.toLowerCase().includes('injury') ||
        incident.description?.toLowerCase().includes('fall')
      )
    ).length;
    const otherAccidents = filteredData.filter(incident => 
      (incident.incidentType === 'Accident' || 
       incident.description?.toLowerCase().includes('accident')) &&
      !(incident.incidentType === 'Traffic Accident' || 
        incident.incidentType === 'Work Accident' ||
        incident.description?.toLowerCase().includes('traffic') ||
        incident.description?.toLowerCase().includes('work'))
    ).length;
    // Incident type analysis
    const incidentTypeCounts = {};
    filteredData.forEach(incident => {
      incidentTypeCounts[incident.incidentType] = (incidentTypeCounts[incident.incidentType] || 0) + 1;
    });
    const mostCommonType = Object.keys(incidentTypeCounts).reduce((a, b) => 
      incidentTypeCounts[a] > incidentTypeCounts[b] ? a : b, 'None');
    // District analysis for 3 districts - count based on detected municipalities
    const districtCounts = {
      '1ST DISTRICT': 0,
      '2ND DISTRICT': 0,
      '3RD DISTRICT': 0
    };
    // Count incidents by detected municipalities
    filteredData.forEach(incident => {
      const detectedMunicipalities = detectMunicipalitiesFromLocation(incident.location, [
        'Abucay', 'Orani', 'Samal', 'Hermosa', // 1ST DISTRICT
        'Balanga City', 'Pilar', 'Orion', 'Limay', // 2ND DISTRICT
        'Bagac', 'Dinalupihan', 'Mariveles', 'Morong' // 3RD DISTRICT
      ]);
      detectedMunicipalities.forEach(municipality => {
        const district = assignDistrictByMunicipality(municipality);
        if (district !== 'UNKNOWN') {
          districtCounts[district]++;
        }
      });
    });
    // Debug: Log detection results for each incident
    console.log('=== MUNICIPALITY DETECTION DEBUG ===');
    filteredData.forEach((incident, index) => {
      const detectedMunicipalities = detectMunicipalitiesFromLocation(incident.location, [
        'Abucay', 'Orani', 'Samal', 'Hermosa', // 1ST DISTRICT
        'Balanga City', 'Pilar', 'Orion', 'Limay', // 2ND DISTRICT
        'Bagac', 'Dinalupihan', 'Mariveles', 'Morong' // 3RD DISTRICT
      ]);
      console.log(`Incident ${index + 1}:`, {
        location: incident.location,
        detectedMunicipalities: detectedMunicipalities,
        assignedDistricts: detectedMunicipalities.map(m => assignDistrictByMunicipality(m))
      });
    });
    console.log('=== END DEBUG ===');
    // Ensure all 3 districts are represented with detected municipalities from locations
    const threeDistricts = {
      '1ST DISTRICT': {
        count: districtCounts['1ST DISTRICT'] || 0,
        municipalities: ['Abucay', 'Orani', 'Samal', 'Hermosa'], // Predefined municipalities
        detectedMunicipalities: filteredData
          .flatMap(incident => detectMunicipalitiesFromLocation(incident.location, ['Abucay', 'Orani', 'Samal', 'Hermosa']))
          .filter((value, index, self) => self.indexOf(value) === index) // Remove duplicates
      },
      '2ND DISTRICT': {
        count: districtCounts['2ND DISTRICT'] || 0,
        municipalities: ['Balanga City', 'Pilar', 'Orion', 'Limay'], // Predefined municipalities
        detectedMunicipalities: filteredData
          .flatMap(incident => detectMunicipalitiesFromLocation(incident.location, ['Balanga City', 'Pilar', 'Orion', 'Limay']))
          .filter((value, index, self) => self.indexOf(value) === index) // Remove duplicates
      },
      '3RD DISTRICT': {
        count: districtCounts['3RD DISTRICT'] || 0,
        municipalities: ['Bagac', 'Dinalupihan', 'Mariveles', 'Morong'], // Predefined municipalities
        detectedMunicipalities: filteredData
          .flatMap(incident => detectMunicipalitiesFromLocation(incident.location, ['Bagac', 'Dinalupihan', 'Mariveles', 'Morong']))
          .filter((value, index, self) => self.indexOf(value) === index) // Remove duplicates
      }
    };
    const mostActiveDistrict = Object.keys(districtCounts).reduce((a, b) => 
      districtCounts[a] > districtCounts[b] ? a : b, 'None');
    // Location analysis
    const locationCounts = {};
    const municipalityCounts = {};
    filteredData.forEach(incident => {
      // Count by specific location
      if (incident.location) {
        locationCounts[incident.location] = (locationCounts[incident.location] || 0) + 1;
      }
      // Count by municipality
      if (incident.municipality) {
        municipalityCounts[incident.municipality] = (municipalityCounts[incident.municipality] || 0) + 1;
      }
    });
    // Get top locations and municipalities
    const topLocations = Object.entries(locationCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([location, count]) => ({ location, count }));
    const topMunicipalities = Object.entries(municipalityCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([municipality, count]) => ({ municipality, count }));
    // Monthly trend - improved detection
    const monthlyCounts = {};
    filteredData.forEach(incident => {
      let month = '';
      // Handle different date formats
      if (incident.date) {
        try {
          // Try to parse the date
          const date = new Date(incident.date);
          if (!isNaN(date.getTime())) {
            month = date.toLocaleString('default', { month: 'long' });
          } else {
            // Fallback: try to extract month from string
            const dateStr = incident.date.toString().toLowerCase();
            const monthNames = [
              'january', 'february', 'march', 'april', 'may', 'june',
              'july', 'august', 'september', 'october', 'november', 'december',
              'jan', 'feb', 'mar', 'apr', 'may', 'jun',
              'jul', 'aug', 'sep', 'oct', 'nov', 'dec'
            ];
            for (let i = 0; i < monthNames.length; i++) {
              if (dateStr.includes(monthNames[i])) {
                month = new Date(2024, i % 12, 1).toLocaleString('default', { month: 'long' });
                break;
              }
            }
          }
        } catch (error) {
          console.log('Date parsing error for incident:', incident.date);
        }
      }
      if (month) {
        monthlyCounts[month] = (monthlyCounts[month] || 0) + 1;
      }
    });
    const highestMonth = Object.keys(monthlyCounts).reduce((a, b) => 
      monthlyCounts[a] > monthlyCounts[b] ? a : b, 'None');
    // Resolution rate
    const completionRate = totalIncidents > 0 ? ((completedIncidents / totalIncidents) * 100).toFixed(1) : 0;
    return {
      totalIncidents,
              completedIncidents,
      actionTakenIncidents,
      underInvestigation,
      drugsIncidents,
      othersIncidents,
      accidentsIncidents,
      trafficAccidents,
      workAccidents,
      otherAccidents,
      mostCommonType,
      mostActiveDistrict,
      highestMonth,
      completionRate,
      incidentTypeCounts,
      districtCounts,
      threeDistricts,
      monthlyCounts,
      topLocations,
      topMunicipalities,
      locationCounts,
      municipalityCounts
    };
  };
  return (
    <Layout onLogout={onLogout} onNavigate={onNavigate} currentPage={currentPage}>
      <div className="flex h-full flex-col overflow-hidden">
        {/* Header/Navbar */}
        <PageHeader
          icon={AlertTriangle}
          eyebrow={
            <>
              <span className="hidden md:contents"><ToneBadge tone="blue" icon={Shield}>Incident management</ToneBadge></span>
              {isOnline ? (
                <ToneBadge tone="emerald">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  Online
                </ToneBadge>
              ) : (
                <ToneBadge tone="amber" icon={AlertTriangle}>Offline</ToneBadge>
              )}
              {isViewOnly && <ToneBadge tone="slate" icon={Eye}>View only</ToneBadge>}
              <span className="text-[13px] font-medium text-slate-600 md:hidden">{selectedMonth === "all" ? "All months" : selectedMonth} {selectedYear === "all" ? "" : selectedYear}</span>
              <span className="hidden text-xs text-muted-foreground md:inline">{selectedMonth} {selectedYear}</span>
            </>
          }
          title="Incidents Reports"
          description={<span className="hidden md:inline">Manage and track incident reports with comprehensive analytics</span>}
          className="max-md:[&>div>div]:gap-0"
          actions={
            <>
              {/* Phone: one compact "more" menu (Last added + data tools), pinned to the header's top-right */}
              <div className="absolute right-3 top-2.5 md:hidden">
                <DropdownMenu modal={false}>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="icon" className="size-10 rounded-full" aria-label="More options">
                      <MoreHorizontal className="size-5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-[min(20rem,calc(100vw-1.5rem))]" align="end" sideOffset={6}>
                    <DropdownMenuLabel className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <History className="size-3.5" />
                      Last added (any month)
                    </DropdownMenuLabel>
                    {recentlyAdded.length === 0 ? (
                      <p className="px-2 py-3 text-[13px] text-muted-foreground">No reports entered yet.</p>
                    ) : (
                      recentlyAdded.map((incident, i) => (
                        <DropdownMenuItem
                          key={incident.id || i}
                          onClick={() => openIncidentDetails(incident)}
                          className="min-h-11 cursor-pointer flex-col items-start gap-0.5"
                        >
                          <div className="flex w-full items-center justify-between gap-2">
                            <span className="truncate text-[13px] font-semibold text-slate-900">
                              {incident.incidentType || "No department"}
                            </span>
                            <span className="shrink-0 text-xs text-muted-foreground">{formatAddedAt(incident)}</span>
                          </div>
                          <span className="line-clamp-1 text-[13px] text-slate-600">{incident.description || "-"}</span>
                        </DropdownMenuItem>
                      ))
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={openExportModal} className="min-h-10 cursor-pointer gap-3 text-sm">
                      <FileSpreadsheet className="size-4 text-slate-500" />
                      Export Excel
                    </DropdownMenuItem>
                    {!isViewOnly && (
                    <>
                    <DropdownMenuItem onClick={handleImportExcel} className="min-h-10 cursor-pointer gap-3 text-sm">
                      <Upload className="size-4 text-slate-500" />
                      Import Excel/CSV
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => setShowBulkDeleteModal(true)}
                      disabled={cleanupLoading}
                      className="min-h-10 cursor-pointer gap-3 text-sm text-rose-600 focus:bg-rose-50 focus:text-rose-700"
                    >
                      <Trash2 className="size-4 text-rose-600" />
                      Delete data
                    </DropdownMenuItem>
                    </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <div className="hidden md:contents">
              {/* Last added: the latest reports entered, from any month */}
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="min-w-0 flex-1 sm:flex-none">
                    <History />
                    Last added
                    <ChevronDown className="opacity-70" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-[min(20rem,calc(100vw-1.5rem))]" align="end" sideOffset={5}>
                  <DropdownMenuLabel className="text-xs text-muted-foreground">Last 5 reports entered (any month)</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {recentlyAdded.length === 0 ? (
                    <p className="px-2 py-3 text-xs text-muted-foreground">No reports entered yet.</p>
                  ) : (
                    recentlyAdded.map((incident, i) => (
                      <DropdownMenuItem
                        key={incident.id || i}
                        onClick={() => openIncidentDetails(incident)}
                        className="cursor-pointer flex-col items-start gap-0.5"
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="truncate text-xs font-semibold text-slate-900">
                            {incident.incidentType || "No department"}
                          </span>
                          <span className="shrink-0 text-[11px] text-muted-foreground">{formatAddedAt(incident)}</span>
                        </div>
                        <span className="line-clamp-1 text-xs text-slate-600">{incident.description || "-"}</span>
                        <span className="text-[11px] text-muted-foreground">
                          {[incident.municipality, [incident.month, incident.year].filter(Boolean).join(" ")].filter(Boolean).join(" · ")}
                          {i === 0 && <span className="ml-1 font-medium text-blue-600">· Latest</span>}
                        </span>
                      </DropdownMenuItem>
                    ))
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
              {/* View Options Dropdown */}
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button className="min-w-0 flex-1 sm:flex-none">
                    <Menu />
                    View options
                    <ChevronDown className="opacity-70" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-[min(16rem,calc(100vw-1.5rem))]" align="end" sideOffset={5}>
                  {!isViewOnly && (
                  <>
                  <DropdownMenuLabel className="text-xs text-muted-foreground">Incident management</DropdownMenuLabel>
                  <DropdownMenuItem
                    onClick={() => setShowAddModal(true)}
                    disabled={loading}
                    className="cursor-pointer gap-3"
                  >
                    <Plus className="size-4 text-slate-500" />
                    <span>Add new incident</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  </>
                  )}
                  <DropdownMenuLabel className="text-xs text-muted-foreground">Data management</DropdownMenuLabel>
                  {!isViewOnly && (
                  <DropdownMenuItem
                    onClick={handleImportExcel}
                    className="cursor-pointer gap-3"
                  >
                    <Upload className="size-4 text-slate-500" />
                    <span>Import Excel/CSV</span>
                  </DropdownMenuItem>
                  )}
                  <DropdownMenuItem
                    onClick={openExportModal}
                    className="cursor-pointer gap-3"
                  >
                    <FileSpreadsheet className="size-4 text-slate-500" />
                    <span>Export Excel (monthly sheets)</span>
                  </DropdownMenuItem>
                  {!isViewOnly && (
                  <>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel className="text-xs text-muted-foreground">Data cleanup</DropdownMenuLabel>
                  <DropdownMenuItem
                    onClick={() => setShowBulkDeleteModal(true)}
                    disabled={cleanupLoading}
                    className="cursor-pointer gap-3 text-rose-600 focus:bg-rose-50 focus:text-rose-700"
                  >
                    <Trash2 className="size-4 text-rose-600" />
                    <span>Delete</span>
                  </DropdownMenuItem>
                  </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
              </div>
              <input
                id="incidents-file-input"
                name="incidents-file-input"
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept=".csv,.xlsx,.xls"
                className="hidden"
              />
            </>
          }
        />

        {/* Scrollable Content */}
        <PageBody className="space-y-4 pt-0 pb-28 md:space-y-6 md:py-6">
          {/* Phone: compact sticky filter bar (month + year, search, district) */}
          <div className="sticky top-0 z-20 -mx-4 space-y-2 border-b bg-white/95 px-4 py-2.5 backdrop-blur-md sm:-mx-6 sm:px-6 md:hidden">
            <div className="grid grid-cols-2 gap-2">
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger id="month-filter-mobile" name="month-filter-mobile" aria-label="Month" className="h-10 w-full bg-white">
                  <SelectValue placeholder="Month" />
                </SelectTrigger>
                <SelectContent>
                  {[
                        'January', 'February', 'March', 'April', 'May', 'June',
                        'July', 'August', 'September', 'October', 'November', 'December'
                      ].map((month) => (
                    <SelectItem key={month} value={month}>
                      {month}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger id="year-filter-mobile" name="year-filter-mobile" aria-label="Year" className="h-10 w-full bg-white">
                  <SelectValue placeholder="Year" />
                </SelectTrigger>
                <SelectContent>
                  {yearOptions.map((year) => (
                    <SelectItem key={year} value={year}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <SearchInput
                value={searchTerm}
                onChange={setSearchTerm}
                placeholder="Search reports..."
                className="min-w-0 flex-1"
              />
              <Select value={filterDistrict} onValueChange={setFilterDistrict}>
                <SelectTrigger
                  id="district-filter-mobile"
                  name="district-filter-mobile"
                  aria-label="District"
                  className={cn("h-10 w-[7.5rem] shrink-0 bg-white text-[13px]", filterDistrict !== "all" && "border-blue-300 bg-blue-50 text-blue-700")}
                >
                  <Building2 className="size-4 text-slate-400" />
                  <SelectValue placeholder="District" />
                </SelectTrigger>
                <SelectContent align="end">
                  <SelectItem value="all">All Districts</SelectItem>
                  {availableDistricts.map((district) => (
                    <SelectItem key={district} value={district}>
                      {district}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {(searchTerm || filterDistrict !== "all") && (
              <div className="flex items-center justify-between gap-2">
                <p className="min-w-0 truncate text-[13px] text-muted-foreground">
                  {filteredIncidents.length.toLocaleString()} {filteredIncidents.length === 1 ? "match" : "matches"}
                  {filterDistrict !== "all" && <> · {filterDistrict}</>}
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-9 shrink-0 text-[13px]"
                  onClick={() => {
                    setSearchTerm("");
                    setFilterDistrict("all");
                    setFilterMunicipality("all");
                  }}
                >
                  <Eraser />
                  Clear
                </Button>
              </div>
            )}
          </div>
          {/* Connection Error Display */}
          {connectionError && (
            <div className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center">
              <div className="flex flex-1 items-start gap-3">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-600">
                  <AlertTriangle className="size-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-rose-800">
                    {connectionError}
                  </p>
                  {!isOnline && (
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-rose-600">
                      <Radio className="size-3" />
                      You are currently offline
                    </p>
                  )}
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={loadIncidents}
                disabled={loading}
                className="border-rose-300 text-rose-700 hover:bg-rose-100"
              >
                <RefreshCw />
                Retry
              </Button>
            </div>
          )}
          {/* Connection Status Indicator */}
          {!isOnline && !connectionError && (
            <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-600">
                <Radio className="size-4" />
              </div>
              <p className="text-sm font-medium text-amber-800">
                You are currently offline. Some features may not work properly.
              </p>
            </div>
          )}
          {/* Quick Stats */}
          <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 md:mx-0 md:grid md:grid-cols-2 md:gap-4 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-4 [&>*]:w-[44%] [&>*]:min-w-[9.5rem] [&>*]:shrink-0 [&>*]:snap-start md:[&>*]:w-auto md:[&>*]:min-w-0">
            <StatCard
              label="Total incidents"
              value={stats.total.toLocaleString()}
              icon={AlertTriangle}
              tone="blue"
            />
            <StatCard
              label="Action taken"
              value={stats.actionTaken.toLocaleString()}
              icon={CheckCircle}
              tone="emerald"
            />
            <StatCard
              label="Drug related"
              value={stats.drugs.toLocaleString()}
              icon={Shield}
              tone="rose"
            />
            <StatCard
              label="Accidents"
              value={stats.accidents.toLocaleString()}
              icon={Car}
              tone="amber"
            />
          </div>
          {/* Report Filters (phones use the sticky bar above) */}
          <Card className="hidden gap-0 py-0 md:flex">
            <CardContent className="p-4 sm:p-5">
              <SectionTitle
                icon={Filter}
                tone="slate"
                title="Filters & search"
                description="Narrow down the incident list by period, district or keyword"
                action={
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-9 sm:h-8"
                      aria-label="Current month"
                      onClick={() => {
                        const now = new Date();
                        setSelectedMonth(now.toLocaleString('en-US', { month: 'long' }));
                        setSelectedYear(String(now.getFullYear()));
                      }}
                    >
                      <Calendar />
                      <span className="hidden sm:inline">Current month</span>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-9 sm:h-8"
                      aria-label="Clear filters"
                      onClick={() => {
                        setSearchTerm("");
                        setSelectedMonth(new Date().toLocaleString('en-US', { month: 'long' }));
                        setSelectedYear(new Date().getFullYear().toString());
                        setFilterDistrict("all");
                        setFilterMunicipality("all");
                      }}
                    >
                      <Eraser />
                      <span className="hidden sm:inline">Clear filters</span>
                    </Button>
                  </div>
                }
              />

              <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <div className="col-span-2 flex flex-col gap-2 sm:col-span-1">
                  <Label className="text-xs font-medium text-muted-foreground">Search</Label>
                  <SearchInput
                    value={searchTerm}
                    onChange={setSearchTerm}
                    placeholder="Search municipalities..."
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="month-filter" className="text-xs font-medium text-muted-foreground">Month</Label>
                  <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                    <SelectTrigger id="month-filter" name="month-filter" className="h-10 w-full">
                      <SelectValue placeholder="Month" />
                    </SelectTrigger>
                    <SelectContent>
                      {[
                        'January', 'February', 'March', 'April', 'May', 'June',
                        'July', 'August', 'September', 'October', 'November', 'December'
                      ].map((month) => (
                        <SelectItem key={month} value={month}>
                          {month}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="year-filter" className="text-xs font-medium text-muted-foreground">Year</Label>
                  <Select value={selectedYear} onValueChange={setSelectedYear}>
                    <SelectTrigger id="year-filter" name="year-filter" className="h-10 w-full">
                      <SelectValue placeholder="Year" />
                    </SelectTrigger>
                    <SelectContent>
                      {yearOptions.map((year) => (
                        <SelectItem key={year} value={year}>
                          {year}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="col-span-2 flex flex-col gap-2 sm:col-span-1">
                  <Label htmlFor="district-filter" className="text-xs font-medium text-muted-foreground">District</Label>
                  <Select value={filterDistrict} onValueChange={setFilterDistrict}>
                    <SelectTrigger id="district-filter" name="district-filter" className="h-10 w-full">
                      <SelectValue placeholder="All Districts" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Districts</SelectItem>
                      {availableDistricts.map((district) => (
                        <SelectItem key={district} value={district}>
                          {district}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Active Filters Display */}
              {(searchTerm || filterDistrict !== "all") && (
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-4">
                  <span className="text-xs font-medium text-muted-foreground">Active filters:</span>
                  {searchTerm && (
                    <ToneBadge tone="slate" icon={Search}>
                      Search: "{searchTerm}"
                    </ToneBadge>
                  )}
                  <ToneBadge tone="slate" icon={Calendar}>
                    {selectedMonth} {selectedYear}
                  </ToneBadge>
                  {filterDistrict !== "all" && (
                    <ToneBadge tone="slate" icon={Building2}>
                      District: {filterDistrict}
                    </ToneBadge>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
          {/* Incidents Table */}
          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="flex flex-col gap-3 border-b px-4 py-3 sm:px-5 md:flex-row md:items-center md:justify-between md:py-4">
              <div className="min-w-0">
                <CardTitle className="text-base">Incident reports</CardTitle>
                <CardDescription>
                  {filteredIncidents.length.toLocaleString()} {filteredIncidents.length === 1 ? 'record' : 'records'} for {selectedMonth === "all" ? "all months" : selectedMonth} {selectedYear === "all" ? "" : selectedYear}
                  <span className="hidden sm:inline"> · newest entered first</span>
                </CardDescription>
              </div>
              <div className="hidden shrink-0 items-center gap-2 md:flex">
                <Button variant="outline" size="sm" onClick={openExportModal} className="hidden h-8 md:inline-flex">
                  <FileSpreadsheet />
                  Export Excel
                </Button>
                {!isViewOnly && (
                <Button size="sm" onClick={() => setShowAddModal(true)} disabled={loading} className="hidden h-8 md:inline-flex">
                  <Plus />
                  Add report
                </Button>
                )}
              </div>
            </CardHeader>

            {loading ? (
              <div className="flex items-center justify-center gap-2 p-10 text-sm text-muted-foreground">
                <RotateCcw className="size-4 animate-spin" />
                <span>Loading incident reports...</span>
              </div>
            ) : filteredIncidents.length === 0 ? (
              incidents.length === 0 ? (
                <EmptyState
                  icon={FileText}
                  title="No incidents found."
                  description={'Click "Add report" to create your first incident or import data from Excel.'}
                />
              ) : (
                <EmptyState
                  icon={Search}
                  title="No incidents match your current filters."
                  description='Try another month or year, or open "Last added" to find a report you just entered.'
                />
              )
            ) : (
              <>
                {/* Desktop / tablet: table */}
                <div className="hidden md:block">
                  <Table className="w-full table-fixed">
                    <TableCaption className="sr-only">Incident reports for the selected period.</TableCaption>
                    <colgroup>
                      <col className="w-12" />
                      <col className="w-[26%]" />
                      <col className="w-[13%]" />
                      <col className="w-[16%]" />
                      <col className="w-[17%]" />
                      <col className="w-[17%]" />
                      <col className="w-28" />
                    </colgroup>
                    <TableHeader className="sticky top-0 z-10 bg-slate-50">
                      <TableRow className="hover:bg-slate-50">
                        {["#", "Incident", "When", "Where", "Who", "Action taken"].map((h) => (
                          <TableHead key={h} className="h-10 px-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                            {h}
                          </TableHead>
                        ))}
                        <TableHead className="h-10 px-3 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                          <span className="sr-only">Actions</span>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedIncidents.map((incident, index) => {
                        const isLast = incident.id && incident.id === lastAddedId;
                        return (
                          <TableRow
                            key={incident.id || index}
                            onClick={() => openIncidentDetails(incident)}
                            className={cn(
                              "group cursor-pointer align-top",
                              isLast ? "bg-blue-50/50 hover:bg-blue-50" : "hover:bg-slate-50/80"
                            )}
                          >
                            <TableCell className="px-3 py-3 align-top text-xs tabular-nums text-slate-400">
                              {startIndex + index + 1}
                            </TableCell>
                            <TableCell className="whitespace-normal px-3 py-3 align-top">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span title={incident.incidentType}>
                                  <ToneBadge tone={departmentTone(incident.incidentType)} className="max-w-full">
                                    <span className="truncate">{departmentLabel(incident.incidentType)}</span>
                                  </ToneBadge>
                                </span>
                                {isLast && (
                                  <ToneBadge tone="blue" icon={History}>
                                    Last added · {formatAddedAt(incident)}
                                  </ToneBadge>
                                )}
                              </div>
                              <p className="mt-1.5 line-clamp-3 break-words text-[13px] font-medium leading-snug text-slate-900" title={incident.description}>
                                {incident.description || '-'}
                              </p>
                            </TableCell>
                            <TableCell className="whitespace-normal px-3 py-3 align-top">
                              <p className="line-clamp-3 break-words text-xs leading-relaxed text-slate-700" title={incident.date}>
                                {incident.date || '-'}
                              </p>
                            </TableCell>
                            <TableCell className="whitespace-normal px-3 py-3 align-top">
                              <p className="line-clamp-2 break-words text-xs leading-relaxed text-slate-700" title={incident.location}>
                                {incident.location || '-'}
                              </p>
                              {(incident.municipality || incident.district) && (
                                <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                                  <MapPin className="size-3 shrink-0" />
                                  <span className="truncate">
                                    {[incident.municipality, incident.district].filter(Boolean).join(" · ")}
                                  </span>
                                </p>
                              )}
                            </TableCell>
                            <TableCell className="whitespace-normal px-3 py-3 align-top">
                              <p className="line-clamp-3 whitespace-pre-line break-words text-xs leading-relaxed text-slate-700" title={incident.officer}>
                                {incident.officer || '-'}
                              </p>
                            </TableCell>
                            <TableCell className="whitespace-normal px-3 py-3 align-top">
                              {incident.actionType ? (
                                <ToneBadge tone="emerald" className="h-auto whitespace-normal text-left leading-tight">
                                  {incident.actionType}
                                </ToneBadge>
                              ) : (
                                <span className="text-xs italic text-muted-foreground">No action yet</span>
                              )}
                              {incident.actionDescription && (
                                <p className="mt-1.5 line-clamp-2 break-words text-xs leading-relaxed text-slate-600" title={incident.actionDescription}>
                                  {incident.actionDescription}
                                </p>
                              )}
                            </TableCell>
                            <TableCell className="px-2 py-2.5 align-top" onClick={(e) => e.stopPropagation()}>
                              <div className="flex items-center justify-end gap-0.5 opacity-70 transition-opacity group-hover:opacity-100">
                                {renderRowActions(incident)}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>

                {/* Phone: cards */}
                <ul className="divide-y md:hidden">
                  {paginatedIncidents.map((incident, index) => {
                    const isLast = incident.id && incident.id === lastAddedId;
                    return (
                      <li
                        key={incident.id || index}
                        role="button"
                        tabIndex={0}
                        aria-label={`Open report: ${departmentLabel(incident.incidentType)}`}
                        className={cn(
                          "relative cursor-pointer px-4 py-3.5 transition-colors active:bg-slate-100",
                          isLast ? "bg-blue-50/50" : "bg-white"
                        )}
                        onClick={() => openIncidentDetails(incident)}
                        onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openIncidentDetails(incident); } }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 flex-wrap items-center gap-1.5 pt-1">
                            <ToneBadge tone={departmentTone(incident.incidentType)} className="max-w-full">
                              <span className="truncate">{departmentLabel(incident.incidentType)}</span>
                            </ToneBadge>
                            {isLast && <ToneBadge tone="blue" icon={History}>Last added</ToneBadge>}
                          </div>
                          <div className="-mr-2 -mt-1 shrink-0" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                            {renderPhoneRowMenu(incident)}
                          </div>
                        </div>
                        <p className="mt-1.5 line-clamp-3 break-words text-[15px] font-semibold leading-snug text-slate-900">{incident.description || '-'}</p>
                        <div className="mt-2 space-y-1 text-[13px] leading-snug text-slate-600">
                          {incident.date && (
                            <p className="flex items-start gap-2"><Clock className="mt-0.5 size-3.5 shrink-0 text-slate-400" /><span className="line-clamp-2 break-words">{incident.date}</span></p>
                          )}
                          {(incident.location || incident.municipality) && (
                            <p className="flex items-start gap-2">
                              <MapPin className="mt-0.5 size-3.5 shrink-0 text-slate-400" />
                              <span className="line-clamp-2 break-words">
                                {incident.location || incident.municipality}
                                {incident.location && incident.municipality && <span className="text-slate-400"> · {incident.municipality}</span>}
                              </span>
                            </p>
                          )}
                        </div>
                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          {incident.actionType ? (
                            <ToneBadge tone="emerald" icon={CheckCircle} className="h-auto min-w-0 whitespace-normal py-0.5 text-left leading-tight">{incident.actionType}</ToneBadge>
                          ) : (
                            <span className="text-[13px] italic text-muted-foreground">No action yet</span>
                          )}
                          <ChevronRight className="size-4 shrink-0 text-slate-300" />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}

            {/* Pagination Controls */}
            {filteredIncidents.length > 0 && (
              <div className="flex flex-col items-center justify-between gap-3 border-t bg-slate-50/60 px-4 py-3 sm:flex-row sm:px-5">
                {/* Items per page selector */}
                <div className="flex items-center gap-2">
                  <Label htmlFor="itemsPerPage" className="text-xs font-medium text-muted-foreground">
                    Show
                  </Label>
                  <Select value={itemsPerPage.toString()} onValueChange={(value) => {
                    setItemsPerPage(parseInt(value));
                    setPaginationPage(1);
                  }}>
                    <SelectTrigger id="itemsPerPage" name="itemsPerPage" size="sm" className="w-20 bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5">5</SelectItem>
                      <SelectItem value="10">10</SelectItem>
                      <SelectItem value="25">25</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                      <SelectItem value="100">100</SelectItem>
                    </SelectContent>
                  </Select>
                  <span className="text-xs text-muted-foreground">entries</span>
                </div>

                {/* Pagination info */}
                <div className="text-center text-xs text-muted-foreground">
                  Showing <span className="font-semibold text-slate-700">{startIndex + 1}</span> to <span className="font-semibold text-slate-700">{Math.min(endIndex, filteredIncidents.length)}</span> of <span className="font-semibold text-slate-700">{filteredIncidents.length}</span> entries
                </div>

                {/* Pagination buttons */}
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="size-9 sm:size-8"
                    onClick={prevPage}
                    disabled={paginationPage === 1}
                    title="Previous page"
                    aria-label="Previous page"
                  >
                    <ChevronLeft />
                  </Button>

                  {/* Page numbers */}
                  <span className="px-2 text-xs font-medium tabular-nums text-slate-600 sm:hidden">
                    Page {paginationPage} of {totalPages}
                  </span>
                  <div className="hidden items-center gap-1 sm:flex">
                    {(() => {
                      const pages = [];
                      const maxVisiblePages = 5;

                      if (totalPages <= maxVisiblePages) {
                        // Show all pages if total is 5 or less
                        for (let i = 1; i <= totalPages; i++) {
                          pages.push(i);
                        }
                      } else {
                        // Always show first page
                        pages.push(1);

                        let startPage, endPage;

                        if (paginationPage <= 3) {
                          // Near the beginning
                          startPage = 2;
                          endPage = 4;
                        } else if (paginationPage >= totalPages - 2) {
                          // Near the end
                          startPage = totalPages - 3;
                          endPage = totalPages - 1;
                        } else {
                          // In the middle
                          startPage = paginationPage - 1;
                          endPage = paginationPage + 1;
                        }

                        // Add ellipsis if there's a gap after first page
                        if (startPage > 2) {
                          pages.push('ellipsis1');
                        }

                        // Add middle pages
                        for (let i = startPage; i <= endPage; i++) {
                          if (i > 1 && i < totalPages) {
                            pages.push(i);
                          }
                        }

                        // Add ellipsis if there's a gap before last page
                        if (endPage < totalPages - 1) {
                          pages.push('ellipsis2');
                        }

                        // Always show last page (if more than 1 page)
                        if (totalPages > 1) {
                          pages.push(totalPages);
                        }
                      }

                      return pages.map((page, index) => {
                        if (typeof page === 'string') {
                          // Render ellipsis
                          return (
                            <span key={page} className="px-1.5 text-xs text-slate-400">
                              ...
                            </span>
                          );
                        }

                        // Render page button
                        return (
                          <Button
                            key={page}
                            variant={paginationPage === page ? 'default' : 'ghost'}
                            size="icon-sm"
                            onClick={() => goToPage(page)}
                            className="tabular-nums"
                          >
                            {page}
                          </Button>
                        );
                      });
                    })()}
                  </div>

                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="size-9 sm:size-8"
                    onClick={nextPage}
                    disabled={paginationPage === totalPages}
                    title="Next page"
                    aria-label="Next page"
                  >
                    <ChevronRight />
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </PageBody>

        {/* Phone: floating Add report button, above the bottom navigation */}
        {!isViewOnly && (
        <Button
          onClick={() => setShowAddModal(true)}
          disabled={loading}
          className="fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 h-12 gap-2 rounded-full px-5 text-[15px] font-semibold shadow-lg shadow-primary/30 md:hidden"
          aria-label="Add report"
        >
          <Plus className="size-5" />
          Add report
        </Button>
        )}

      {/* Clear Incidents Data Modal */}
      <Dialog
        open={showClearIncidentsModal}
        onOpenChange={(open) => { if (!open) setShowClearIncidentsModal(false); }}
      >
        <DialogContent className="sm:max-w-md lg:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-100">
                <Trash2 className="size-5" />
              </div>
              <div className="text-left">
                <DialogTitle>Clear incidents data</DialogTitle>
                <DialogDescription>
                  Choose what scope you want to clear. This action cannot be undone.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors hover:bg-slate-50 has-[:checked]:border-blue-200 has-[:checked]:bg-blue-50/60">
                <input
                  type="radio"
                  name="clear-scope"
                  value="month_year"
                  checked={clearScope === "month_year"}
                  onChange={() => setClearScope("month_year")}
                  className="mt-0.5 size-4 accent-primary"
                />
                <div className="flex-1">
                  <div className="text-sm font-semibold text-slate-900">Clear by month and year</div>
                  <div className="text-xs text-muted-foreground">Delete incidents that fall within the selected month.</div>
                </div>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors hover:bg-slate-50 has-[:checked]:border-blue-200 has-[:checked]:bg-blue-50/60">
                <input
                  type="radio"
                  name="clear-scope"
                  value="year"
                  checked={clearScope === "year"}
                  onChange={() => setClearScope("year")}
                  className="mt-0.5 size-4 accent-primary"
                />
                <div className="flex-1">
                  <div className="text-sm font-semibold text-slate-900">Clear whole year</div>
                  <div className="text-xs text-muted-foreground">Delete incidents that fall within the selected year.</div>
                </div>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-rose-200 bg-rose-50/60 p-3 transition-colors hover:bg-rose-50">
                <input
                  type="radio"
                  name="clear-scope"
                  value="all"
                  checked={clearScope === "all"}
                  onChange={() => setClearScope("all")}
                  className="mt-0.5 size-4 accent-rose-600"
                />
                <div className="flex-1">
                  <div className="text-sm font-semibold text-rose-900">Delete all data</div>
                  <div className="flex items-center gap-1 text-xs text-rose-600">
                    <AlertTriangle className="size-3.5 shrink-0" />
                    Delete ALL incidents from the database. This cannot be undone!
                  </div>
                </div>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className={`space-y-1.5 ${clearScope === "all" ? "opacity-50 pointer-events-none" : clearScope !== "month_year" ? "opacity-50 pointer-events-none" : ""}`}>
                <Label htmlFor="clear-target-month" className="text-xs text-muted-foreground">Month</Label>
                <Select value={clearTargetMonth} onValueChange={setClearTargetMonth}>
                  <SelectTrigger id="clear-target-month" name="clear-target-month" className="w-full">
                    <SelectValue placeholder="Month" />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 12 }).map((_, idx) => {
                      const monthName = new Date(2020, idx, 1).toLocaleString('en-US', { month: 'long' });
                      return (
                        <SelectItem key={monthName} value={monthName}>
                          {monthName}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              <div className={`space-y-1.5 ${clearScope === "all" ? "opacity-50 pointer-events-none" : ""}`}>
                <Label htmlFor="clear-target-year" className="text-xs text-muted-foreground">Year</Label>
                <Select value={clearTargetYear} onValueChange={setClearTargetYear}>
                  <SelectTrigger id="clear-target-year" name="clear-target-year" className="w-full">
                    <SelectValue placeholder="Year" />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 7 }).map((_, i) => {
                      const year = new Date().getFullYear() - 3 + i;
                      return (
                        <SelectItem key={year} value={String(year)}>
                          {year}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowClearIncidentsModal(false)}
              disabled={cleanupLoading}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={async () => {
                try {
                  toast.loading('Clearing incidents...', { id: 'clear-incidents' });

                  if (clearScope === "all") {
                    // Delete all incidents
                    await clearAllIncidents();
                  } else if (clearScope === "month_year") {
                    const yearNumber = parseInt(clearTargetYear, 10);
                    if (Number.isNaN(yearNumber)) {
                      toast.error('Please select a valid year');
                      return;
                    }
                    const monthIndex = new Date(`${clearTargetMonth} 1, ${yearNumber}`).getMonth();
                    await clearIncidentsForMonthYear(monthIndex, yearNumber);
                  } else {
                    const yearNumber = parseInt(clearTargetYear, 10);
                    if (Number.isNaN(yearNumber)) {
                      toast.error('Please select a valid year');
                      return;
                    }
                    await clearIncidentsForYear(yearNumber);
                  }

                  toast.dismiss('clear-incidents');
                  setShowClearIncidentsModal(false);
                } catch (error) {
                  toast.dismiss('clear-incidents');
                }
              }}
              disabled={cleanupLoading}
            >
              <Trash2 />
              Clear data
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Delete Modal */}
      <Dialog
        open={showBulkDeleteModal}
        onOpenChange={(open) => { if (!open) setShowBulkDeleteModal(false); }}
      >
        <DialogContent className="sm:max-w-md lg:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-100">
                <Trash2 className="size-5" />
              </div>
              <div className="text-left">
                <DialogTitle>Delete data</DialogTitle>
                <DialogDescription>
                  Choose what data you want to delete permanently. This action cannot be undone.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-3">
            <Button
              variant="outline"
              onClick={async () => {
                try {
                  toast.loading('Deleting selected month data...', { id: 'delete-selected-month' });

                  // Get the selected month index (0-based)
                  const monthNames = [
                    "January", "February", "March", "April", "May", "June",
                    "July", "August", "September", "October", "November", "December"
                  ];
                  const monthIndex = monthNames.indexOf(selectedMonth);
                  const yearNumber = parseInt(selectedYear, 10);

                  if (monthIndex === -1 || Number.isNaN(yearNumber)) {
                    toast.error('Invalid month or year selected');
                    return;
                  }

                  await clearIncidentsForMonthYear(monthIndex, yearNumber);
                  toast.dismiss('delete-selected-month');
                  toast.success('Selected month data deleted successfully');
                  setShowBulkDeleteModal(false);
                } catch (error) {
                  toast.dismiss('delete-selected-month');
                  toast.error('Error deleting selected month data');
                }
              }}
              disabled={cleanupLoading}
              className="h-auto w-full justify-start gap-3 whitespace-normal rounded-xl border-amber-200 bg-amber-50/60 p-4 text-left hover:border-amber-300 hover:bg-amber-50"
            >
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                <Calendar className="size-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-amber-900">Delete selected month</div>
                <div className="text-xs font-normal text-amber-700">Delete all incidents from {selectedMonth} {selectedYear}</div>
              </div>
            </Button>

            <Button
              variant="outline"
              onClick={async () => {
                try {
                  toast.loading('Deleting all data...', { id: 'delete-all-data' });
                  await clearAllIncidents();
                  toast.dismiss('delete-all-data');
                  toast.success('All data deleted successfully');
                  setShowBulkDeleteModal(false);
                } catch (error) {
                  toast.dismiss('delete-all-data');
                  toast.error('Error deleting all data');
                }
              }}
              disabled={cleanupLoading}
              className="h-auto w-full justify-start gap-3 whitespace-normal rounded-xl border-rose-200 bg-rose-50/60 p-4 text-left hover:border-rose-300 hover:bg-rose-50"
            >
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-700">
                <Trash2 className="size-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-rose-900">Delete all months</div>
                <div className="flex items-center gap-1 text-xs font-normal text-rose-700">
                  <AlertTriangle className="size-3.5 shrink-0" />
                  Delete ALL incidents permanently from database
                </div>
              </div>
            </Button>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowBulkDeleteModal(false)}
              disabled={cleanupLoading}
            >
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Export Excel (monthly sheets) Modal */}
      <Dialog open={showExportModal} onOpenChange={(open) => { if (!open && !exporting) setShowExportModal(false); }}>
        <DialogContent className="flex max-h-[95vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
          <DialogHeader className="border-b p-4 pt-6 pr-12 sm:p-6 sm:pr-14">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100">
                <FileSpreadsheet className="size-5" />
              </div>
              <div className="text-left">
                <DialogTitle>Export Excel</DialogTitle>
                <DialogDescription>Each month is saved as its own sheet (WHAT, WHEN, WHERE, WHO, WHY, HOW, ACTION TAKEN).</DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
            <div className="space-y-2">
              <Label htmlFor="exportYear">Year</Label>
              <Select value={exportYear} onValueChange={setExportYear}>
                <SelectTrigger id="exportYear" className="w-full sm:w-40">
                  <SelectValue placeholder="Select year" />
                </SelectTrigger>
                <SelectContent>
                  {[...new Set([...yearOptions, exportYear])].sort().map((y) => (
                    <SelectItem key={y} value={y}>{y}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label>Months</Label>
                <div className="flex items-center gap-1">
                  <Button type="button" variant="ghost" size="sm" className="max-sm:h-9" onClick={() => setExportMonths([...MONTH_NAMES])}>
                    All months
                  </Button>
                  <Button type="button" variant="ghost" size="sm" className="max-sm:h-9" onClick={() => setExportMonths([])}>
                    Clear
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {MONTH_NAMES.map((month) => {
                  const count = incidentsForMonth(incidents, month, exportYear).length;
                  const selected = exportMonths.includes(month);
                  return (
                    <button
                      key={month}
                      type="button"
                      onClick={() => toggleExportMonth(month)}
                      aria-pressed={selected}
                      className={cn(
                        "flex min-h-10 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                        selected
                          ? "border-emerald-300 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <span className={cn("flex size-4 items-center justify-center rounded border", selected ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300")}>
                          {selected && <CheckCircle className="size-3" />}
                        </span>
                        {month.slice(0, 3)}
                      </span>
                      <span className={cn("text-xs", count ? "font-medium text-slate-600" : "text-slate-400")}>{count}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-muted-foreground">
                {exportMonths.length === 12
                  ? `All 12 months in one file — one sheet per month (January ${exportYear} … December ${exportYear}).`
                  : exportMonths.length
                    ? `${exportMonths.length} sheet${exportMonths.length === 1 ? "" : "s"}: ${MONTH_NAMES.filter((m) => exportMonths.includes(m)).map((m) => `${m} ${exportYear}`).join(", ")}.`
                    : "Pick the months to export."}
                {" "}Total: {exportMonths.reduce((sum, m) => sum + incidentsForMonth(incidents, m, exportYear).length, 0)} reports.
              </p>
            </div>
          </div>
          <DialogFooter className="border-t bg-white p-4 max-sm:[&>button]:h-11 max-sm:[&>button]:text-[15px]">
            <Button variant="outline" onClick={() => setShowExportModal(false)} disabled={exporting}>
              Cancel
            </Button>
            <Button onClick={handleExportExcel} disabled={exporting || !exportMonths.length}>
              {exporting ? <RefreshCw className="animate-spin" /> : <Download />}
              {exporting ? "Exporting…" : "Export Excel"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Incident Modal */}
      <Dialog
        open={showAddModal}
        onOpenChange={(open) => { if (!open) setShowAddModal(false); }}
      >
        <DialogContent
          className="flex max-h-[95vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl lg:max-w-3xl"
          onInteractOutside={(e) => e.preventDefault()}
        >
          {/* Header */}
          <DialogHeader className="border-b p-4 pt-6 pr-12 sm:p-6 sm:pr-14">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
                <FileText className="size-5" />
              </div>
              <div className="text-left">
                <DialogTitle>Add new action report</DialogTitle>
                <DialogDescription>Fields marked with * are required</DialogDescription>
              </div>
            </div>
          </DialogHeader>
          {/* Content */}
          <div className="flex-1 overflow-y-auto bg-slate-50/60 p-4 sm:p-6">
            <div className="space-y-4">
              {/* Paste from Viber */}
              <div className="rounded-xl border border-violet-200 bg-violet-50/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-700 ring-1 ring-inset ring-violet-200">
                      <ClipboardPaste className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-slate-900 sm:text-sm">Paste from Viber</p>
                      <p className="text-[13px] text-muted-foreground sm:text-xs">
                        Paste the report — even incomplete ones fill whatever is found.
                      </p>
                    </div>
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={handlePasteFromClipboard} className="h-12 w-full shrink-0 border-violet-200 bg-white text-violet-700 hover:bg-violet-50 hover:text-violet-800 max-sm:border-violet-600 max-sm:bg-violet-600 max-sm:text-base max-sm:font-semibold max-sm:text-white max-sm:shadow-sm max-sm:hover:bg-violet-700 max-sm:hover:text-white sm:h-8 sm:w-auto">
                    <ClipboardPaste />
                    Paste report
                  </Button>
                </div>

                <Textarea
                  id="viberReport"
                  name="viberReport"
                  value={viberText}
                  onChange={(e) => setViberText(e.target.value)}
                  onPaste={(e) => {
                    const pasted = e.clipboardData?.getData("text");
                    if (pasted && pasted.trim()) {
                      e.preventDefault();
                      setViberText(pasted);
                      applyViberReport(pasted);
                    }
                  }}
                  placeholder={"…or click here and press Ctrl+V. Example:\nWHAT: …\nWHEN: …\nWHERE: …\nWHO: …\nACTION TAKEN: …"}
                  rows={3}
                  className="mt-3 max-h-48 resize-y bg-white text-sm"
                  autoComplete="off"
                />

                {viberFilled && (viberFilled.labels.length > 0 || viberFilled.unlabeled) && (
                  <div className="mt-3 space-y-1.5 text-[13px] sm:text-xs">
                    {viberFilled.labels.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                          <CheckCircle className="size-3.5" />
                          Filled:
                        </span>
                        {viberFilled.labels.map((label) => (
                          <Badge key={label} variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700">{label}</Badge>
                        ))}
                      </div>
                    )}
                    {missingAddFields.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                          <AlertTriangle className="size-3.5" />
                          Still needed:
                        </span>
                        {missingAddFields.map((label) => (
                          <Badge key={label} variant="outline" className="border-amber-200 bg-amber-50 text-amber-700">{label}</Badge>
                        ))}
                      </div>
                    )}
                    {viberFilled.unlabeled && (
                      <p className="text-muted-foreground">No WHAT / WHEN / WHERE labels found — details were picked out of the text. Please check each field.</p>
                    )}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[13px] text-muted-foreground sm:text-xs">
                    Reads WHAT, WHEN, WHERE, WHO, WHY, HOW, ACTION TAKEN, OTHER INFORMATION (also ANO, KAILAN, SAAN, SINO).
                  </span>
                  <div className="ml-auto flex items-center gap-2 max-sm:w-full max-sm:[&>button]:h-10 max-sm:[&>button]:flex-1">
                    {viberText && (
                      <Button type="button" variant="ghost" size="sm" onClick={() => { setViberText(""); setViberFilled(null); }}>
                        Clear
                      </Button>
                    )}
                    <Button type="button" size="sm" onClick={() => applyViberReport(viberText)} disabled={!viberText.trim()}>
                      <WandSparkles />
                      Fill form
                    </Button>
                  </div>
                </div>
              </div>

              {/* Incident details (5W1H) */}
              <div className="rounded-xl border bg-white p-4 sm:p-5">
                <SectionTitle icon={FileText} tone="blue" title="Incident details" description="What happened, when, where and who was involved" className="mb-4" />
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="incidentType">Department *</Label>
                    <Combobox
                      id="incidentType"
                      name="incidentType"
                      value={newIncident.incidentType}
                      onChange={handleIncidentTypeChange}
                      options={incidentTypes}
                      placeholder="Select or type a department"
                      suggestion={suggestIncidentType(newIncident.description, incidentTypes)}
                      className={isMissing("incidentType") ? "[&_input]:border-amber-400 [&_input]:bg-amber-50/50" : ""}
                    />
                    {newIncident.incidentType && newIncident.incidentType.startsWith("Other (") && (
                      <p className="flex items-start gap-1 text-xs text-primary" title={newIncident.incidentType}>
                        <CheckCircle className="mt-px size-3.5 shrink-0" />
                        <span className="line-clamp-2">Saved as: {newIncident.incidentType}</span>
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="date">When *</Label>
                    <Input
                      id="date"
                      onPaste={handleReportPasteInField}
                      name="date"
                      type="text"
                      placeholder="e.g. December 1, 2026 2:30 PM"
                      value={newIncident.date}
                      onChange={(e) => setNewIncident({...newIncident, date: e.target.value})}
                      autoComplete="off"
                      className={missingRing("date")}
                    />
                    <p className="text-xs text-muted-foreground">The month and year decide where this report is filed.</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="district">District *</Label>
                    <Select value={newIncident.district} onValueChange={handleDistrictChange}>
                      <SelectTrigger id="district" name="district" className="w-full">
                        <SelectValue placeholder="Select district" />
                      </SelectTrigger>
                      <SelectContent>
                        {districts.map((district) => (
                          <SelectItem key={district} value={district}>
                            {district}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="municipality">Municipality *</Label>
                    <Select value={newIncident.municipality} onValueChange={(value) => setNewIncident({...newIncident, municipality: value})}>
                      <SelectTrigger id="municipality" name="municipality" className={cn("w-full", missingRing("municipality"), viberFilled?.muniGuessed && "border-amber-400")}>
                        <SelectValue placeholder="Select municipality" />
                      </SelectTrigger>
                      <SelectContent>
                        {municipalitiesByDistrict[newIncident.district]?.map((municipality) => (
                          <SelectItem key={municipality} value={municipality}>
                            {municipality}
                          </SelectItem>
                        )) || []}
                      </SelectContent>
                    </Select>
                    {viberFilled?.muniGuessed && (
                      <p className="text-xs text-amber-700">No town found in the pasted report — please check.</p>
                    )}
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="location">Where *</Label>
                    <Input
                      id="location"
                      onPaste={handleReportPasteInField}
                      name="location"
                      value={newIncident.location}
                      onChange={(e) => setNewIncident({...newIncident, location: e.target.value})}
                      placeholder="e.g. Brgy. Tuyo, Balanga City, Bataan"
                      autoComplete="street-address"
                      className={missingRing("location")}
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="what">What *</Label>
                    <Textarea
                      id="what"
                      onPaste={handleReportPasteInField}
                      name="what"
                      value={newIncident.description}
                      onChange={(e) => handleDescriptionChange(e.target.value)}
                      placeholder="What happened?"
                      autoComplete="off"
                      rows={2}
                      className={cn("max-h-48 resize-y", missingRing("description"))}
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="officer">Who *</Label>
                    <Textarea
                      id="officer"
                      onPaste={handleReportPasteInField}
                      name="officer"
                      value={newIncident.officer}
                      onChange={(e) => setNewIncident({...newIncident, officer: e.target.value})}
                      placeholder="Persons, vehicles or officers involved"
                      autoComplete="off"
                      rows={2}
                      className={cn("max-h-60 resize-y", missingRing("officer"))}
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="why">Why</Label>
                    <Input
                      id="why"
                      onPaste={handleReportPasteInField}
                      name="why"
                      value={newIncident.why}
                      onChange={(e) => setNewIncident({...newIncident, why: e.target.value})}
                      placeholder="Reason, cause or violation"
                      autoComplete="off"
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="how">How</Label>
                    <Textarea
                      id="how"
                      onPaste={handleReportPasteInField}
                      name="how"
                      value={newIncident.how}
                      onChange={(e) => setNewIncident({...newIncident, how: e.target.value})}
                      placeholder="How did the incident happen?"
                      rows={3}
                      className="max-h-72 resize-y"
                    />
                  </div>
                </div>
              </div>

              {/* Action taken */}
              <div className="rounded-xl border bg-white p-4 sm:p-5">
                <SectionTitle icon={CheckCircle} tone="emerald" title="Action taken" description="What was done about the incident" className="mb-4" />
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="actionType">Action type *</Label>
                    <Select
                      value={newIncident.actionType || "__none__"}
                      onValueChange={(value) => setNewIncident({...newIncident, actionType: value === "__none__" ? "" : value})}
                    >
                      <SelectTrigger id="actionType" name="actionType" className={cn("w-full", missingRing("actionType"))}>
                        <SelectValue placeholder="Select action" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">Select action</SelectItem>
                        {actionTypes.map((type) => (
                          <SelectItem key={type} value={type}>
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="actionDate">Action date</Label>
                    <Input
                      id="actionDate"
                      name="actionDate"
                      type="date"
                      value={newIncident.actionDate}
                      onChange={(e) => setNewIncident({...newIncident, actionDate: e.target.value})}
                      autoComplete="off"
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="assignedOfficer">Assigned officer</Label>
                    <Input
                      id="assignedOfficer"
                      onPaste={handleReportPasteInField}
                      name="assignedOfficer"
                      placeholder="Officer handling the case"
                      value={newIncident.assignedOfficer}
                      onChange={(e) => setNewIncident({...newIncident, assignedOfficer: e.target.value})}
                      autoComplete="name"
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="actionDescription">Action taken</Label>
                    <Textarea
                      id="actionDescription"
                      onPaste={handleReportPasteInField}
                      name="actionDescription"
                      placeholder="e.g. Suspect is under the custody of Balanga CPS for proper disposition"
                      value={newIncident.actionDescription}
                      onChange={(e) => setNewIncident({...newIncident, actionDescription: e.target.value})}
                      rows={3}
                      className="max-h-60 resize-y"
                    />
                  </div>
                </div>
              </div>

              {/* Other information */}
              <div className="rounded-xl border bg-white p-4 sm:p-5">
                <SectionTitle icon={AlertCircle} tone="slate" title="Other information" description="Remarks, notes and who reported it" className="mb-4" />
                <Label htmlFor="otherInfo" className="sr-only">Other information</Label>
                <Textarea
                  id="otherInfo"
                  onPaste={handleReportPasteInField}
                  name="otherInfo"
                  value={newIncident.followUpNotes}
                  onChange={(e) => setNewIncident({...newIncident, followUpNotes: e.target.value})}
                  placeholder="Additional details and notes…"
                  rows={3}
                  className="max-h-60 resize-y"
                />
              </div>
            </div>
          </div>
          {/* Footer */}
          <DialogFooter className="flex-row flex-wrap items-center gap-y-2 border-t bg-white p-4 sm:flex-nowrap sm:justify-between">
            <span className={cn("inline-flex w-full items-center gap-1.5 text-[13px] font-medium sm:mr-auto sm:w-auto sm:text-xs sm:font-normal", missingAddFields.length ? "text-amber-700" : "text-emerald-700")}>
              {missingAddFields.length ? <AlertTriangle className="size-3.5" /> : <CheckCircle className="size-3.5" />}
              {missingAddFields.length
                ? `${missingAddFields.length} required field${missingAddFields.length === 1 ? "" : "s"} left`
                : "All required fields filled"}
            </span>
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <Button
                variant="outline"
                className="h-11 flex-none px-4 text-[15px] sm:h-9 sm:text-sm"
                onClick={() => setShowAddModal(false)}
              >
                Cancel
              </Button>
              <Button onClick={handleAddIncident} className="h-11 flex-1 text-[15px] font-semibold sm:h-9 sm:flex-none sm:text-sm sm:font-medium">
                <Save />
                Save report
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Summary Insights Modal */}
      <Dialog
        open={showSummaryModal}
        onOpenChange={(open) => { if (!open) setShowSummaryModal(false); }}
      >
        <DialogContent className="flex max-h-[95vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-6xl lg:max-w-6xl">
          <DialogHeader className="border-b p-4 pt-6 pr-12 sm:p-6 sm:pr-14">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
                  <BarChart3 className="size-5" />
                </div>
                <div className="text-left">
                  <DialogTitle>Summary insights</DialogTitle>
                  <DialogDescription>Comprehensive analysis of incident data</DialogDescription>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 [&>button]:flex-1 max-sm:[&>button]:h-10 sm:[&>button]:flex-none">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const insights = generateSummaryInsights();
                    alert(`Detection Test Results:
Total Incidents: ${insights.totalIncidents}
Active: ${insights.activeIncidents}
Completed: ${insights.completedIncidents}
Completion Rate: ${insights.completionRate}%

Top District: ${insights.topDistrict}
Top Municipality: ${insights.topMunicipality}
Top Location: ${insights.topLocation}`);
                  }}
                  title="Test Detection"
                >
                  <Zap />
                  Test detection
                </Button>
                <Button
                  size="sm"
                  onClick={exportSummaryToPDF}
                  title="Export to PDF"
                >
                  <Download />
                  Export PDF
                </Button>
              </div>
            </div>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto bg-canvas p-4 sm:p-6">
            {(() => {
              const insights = generateSummaryInsights(filteredIncidents);
              const districtCards = [
                { key: '1ST DISTRICT', tone: 'blue', searches: 'Abucay, Orani, Samal, Hermosa' },
                { key: '2ND DISTRICT', tone: 'emerald', searches: 'Balanga City, Pilar, Orion, Limay' },
                { key: '3RD DISTRICT', tone: 'violet', searches: 'Bagac, Dinalupihan, Mariveles, Morong' },
              ];
              return (
                <div className="space-y-6">
                  {/* Overview Section */}
                  <div className="space-y-3">
                    <SectionTitle
                      icon={AlertCircle}
                      tone="blue"
                      title={<>Data overview {selectedMonth !== "all" && `(${selectedMonth})`}</>}
                    />
                    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
                      <StatCard label="Total incidents" value={insights.totalIncidents} icon={FileText} tone="blue" />
                      <StatCard label="Drugs" value={insights.drugsIncidents} hint="Drug-related incidents" icon={Shield} tone="rose" />
                      <StatCard label="Others" value={insights.othersIncidents} hint="Other incident types" icon={MoreHorizontal} tone="slate" />
                      <StatCard
                        label="Accidents"
                        value={insights.accidentsIncidents}
                        icon={Car}
                        tone="amber"
                        footer={
                          <>
                            <span>Traffic: <strong className="font-semibold text-slate-700">{insights.trafficAccidents}</strong></span>
                            <span>Other: <strong className="font-semibold text-slate-700">{insights.otherAccidents}</strong></span>
                          </>
                        }
                      />
                      <StatCard label="Action taken" value={insights.actionTakenIncidents} hint="Actions completed" icon={CheckCircle} tone="emerald" />
                    </div>
                  </div>
                  {/* Three Districts Analysis */}
                  <Card className="gap-0 py-0">
                    <CardContent className="space-y-5 p-4 sm:p-5">
                      <SectionTitle icon={MapPin} tone="emerald" title="Three districts analysis" />
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                        {districtCards.map(({ key, tone: districtTone, searches }) => (
                          <div key={key} className="space-y-3 rounded-xl border p-4">
                            <Dot tone={districtTone} className="text-sm font-semibold text-slate-900">{key}</Dot>
                            <div className="text-center">
                              <p className="text-3xl font-bold tabular-nums text-slate-900">{insights.threeDistricts[key].count}</p>
                              <p className="text-xs text-muted-foreground">Incidents detected</p>
                            </div>
                            <div className="rounded-lg bg-slate-50 p-3">
                              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                                <MapPin className="size-3.5" />
                                Detected municipalities
                              </p>
                              {insights.threeDistricts[key].detectedMunicipalities.length > 0 ? (
                                <div className="flex flex-wrap gap-1.5">
                                  {insights.threeDistricts[key].detectedMunicipalities.map((municipality, index) => (
                                    <ToneBadge key={index} tone={districtTone} icon={CheckCircle}>
                                      {municipality}
                                    </ToneBadge>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-xs text-muted-foreground">No municipalities detected</p>
                              )}
                            </div>
                            <div className="rounded-lg border border-dashed p-2.5 text-xs text-muted-foreground">
                              <p className="mb-1 flex items-center gap-1.5 font-semibold text-slate-700">
                                <Search className="size-3.5" />
                                How it works
                              </p>
                              <p>Searches for: {searches}</p>
                              <p>in location descriptions</p>
                            </div>
                          </div>
                        ))}
                      </div>
                      {/* Explanation Section */}
                      <div className="rounded-xl border bg-slate-50 p-4">
                        <div className="mb-3 flex items-center gap-2">
                          <AlertCircle className="size-4 text-primary" />
                          <h4 className="text-sm font-semibold text-slate-900">How detection works</h4>
                        </div>
                        <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-600">
                          <li><strong className="font-semibold text-slate-800">Location Analysis:</strong> The system reads the "Location" field from each incident</li>
                          <li><strong className="font-semibold text-slate-800">Municipality Search:</strong> It searches for municipality names within the location text</li>
                          <li><strong className="font-semibold text-slate-800">District Assignment:</strong> Each municipality is automatically assigned to its correct district</li>
                          <li><strong className="font-semibold text-slate-800">Counting:</strong> Incidents are counted based on detected municipalities, not the district field</li>
                          <li><strong className="font-semibold text-slate-800">Example:</strong> "Brgy. Mabuco, Hermosa, Bataan" → Detects "Hermosa" → Counts as 1ST DISTRICT</li>
                        </ul>
                      </div>
                    </CardContent>
                  </Card>
                  {/* Three Districts Overview */}
                  <Card>
                    <CardHeader className="px-4 sm:px-6">
                      <CardTitle className="text-base">Three districts overview</CardTitle>
                    </CardHeader>
                    <CardContent className="px-4 sm:px-6">
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                        {districtCards.map(({ key }) => (
                          <div key={key} className="rounded-xl border p-4 text-center">
                            <div className="mb-2 flex items-center justify-center gap-2">
                              <Building2 className="size-4 text-slate-500" />
                              <span className="text-sm font-semibold text-slate-800">{key}</span>
                            </div>
                            <p className="text-3xl font-bold tabular-nums text-slate-900">{insights.threeDistricts[key].count}</p>
                            <p className="text-xs text-muted-foreground">Incidents</p>
                            <div className="mt-2 text-xs text-slate-600">
                              <p className="font-semibold">Detected municipalities:</p>
                              {insights.threeDistricts[key].detectedMunicipalities.length > 0 ? (
                                <p>{insights.threeDistricts[key].detectedMunicipalities.join(', ')}</p>
                              ) : (
                                <p>No municipalities detected in locations</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                  {/* Incident Type Analysis */}
                  <Card>
                    <CardHeader className="px-4 sm:px-6">
                      <CardTitle className="text-base">Incident type analysis</CardTitle>
                    </CardHeader>
                    <CardContent className="px-4 sm:px-6">
                      {/* Summary Total */}
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-100 bg-blue-50/60 p-3">
                        <span className="text-sm font-semibold text-slate-800">Total incidents by type</span>
                        <Badge className="px-3 py-1 text-sm">
                          {Object.values(insights.incidentTypeCounts).reduce((sum, count) => sum + count, 0)} Total
                        </Badge>
                      </div>
                      <div className="space-y-2">
                        {Object.entries(insights.incidentTypeCounts)
                          .sort(([,a], [,b]) => b - a)
                          .map(([type, count]) => (
                            <div key={type} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                              <span className="min-w-0 break-words text-sm font-medium text-slate-700">{type}</span>
                              <div className="flex shrink-0 items-center gap-2">
                                <span className="text-xs tabular-nums text-muted-foreground">
                                  {((count / Object.values(insights.incidentTypeCounts).reduce((sum, c) => sum + c, 0)) * 100).toFixed(1)}%
                                </span>
                                <ToneBadge tone="blue">
                                  {count} incidents
                                </ToneBadge>
                              </div>
                            </div>
                          ))}
                      </div>
                    </CardContent>
                  </Card>
                  {/* Location Analysis */}
                  <Card>
                    <CardHeader className="px-4 sm:px-6">
                      <CardTitle className="text-base">Location analysis</CardTitle>
                    </CardHeader>
                    <CardContent className="px-4 sm:px-6">
                      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        {/* Top Municipalities */}
                        <div>
                          <h4 className="mb-3 text-sm font-semibold text-slate-700">Top municipalities</h4>
                          <div className="space-y-2">
                            {insights.topMunicipalities.length > 0 ? (
                              insights.topMunicipalities.map((item, index) => (
                                <div key={item.municipality} className="flex items-center justify-between gap-3 rounded-lg border p-2.5">
                                  <div className="flex min-w-0 items-center gap-2">
                                    <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-600">#{index + 1}</span>
                                    <span className="min-w-0 break-words text-sm font-medium text-slate-700">{item.municipality}</span>
                                  </div>
                                  <ToneBadge tone="blue" className="shrink-0">
                                    {item.count} incidents
                                  </ToneBadge>
                                </div>
                              ))
                            ) : (
                              <div className="py-4 text-center text-sm text-muted-foreground">
                                No municipality data available
                              </div>
                            )}
                          </div>
                        </div>
                        {/* Top Specific Locations */}
                        <div>
                          <h4 className="mb-3 text-sm font-semibold text-slate-700">Top specific locations</h4>
                          <div className="space-y-2">
                            {insights.topLocations.length > 0 ? (
                              insights.topLocations.map((item, index) => (
                                <div key={item.location} className="flex items-center justify-between gap-3 rounded-lg border p-2.5">
                                  <div className="flex min-w-0 items-center gap-2">
                                    <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-600">#{index + 1}</span>
                                    <span className="truncate text-sm font-medium text-slate-700" title={item.location}>
                                      {item.location.length > 25 ? item.location.substring(0, 25) + '...' : item.location}
                                    </span>
                                  </div>
                                  <ToneBadge tone="emerald" className="shrink-0">
                                    {item.count} incidents
                                  </ToneBadge>
                                </div>
                              ))
                            ) : (
                              <div className="py-4 text-center text-sm text-muted-foreground">
                                No location data available
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  {/* District Analysis */}
                  <Card>
                    <CardHeader className="px-4 sm:px-6">
                      <CardTitle className="text-base">District activity</CardTitle>
                    </CardHeader>
                    <CardContent className="px-4 sm:px-6">
                      <div className="space-y-2">
                        {Object.entries(insights.districtCounts)
                          .sort(([,a], [,b]) => b - a)
                          .map(([district, count]) => (
                            <div key={district} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                              <span className="min-w-0 break-words text-sm font-medium text-slate-700">{district}</span>
                              <ToneBadge tone="emerald" className="shrink-0">
                                {count} incidents
                              </ToneBadge>
                            </div>
                          ))}
                      </div>
                    </CardContent>
                  </Card>
                  {/* Monthly Trends */}
                  <Card>
                    <CardHeader className="px-4 sm:px-6">
                      <CardTitle className="flex items-center gap-2 text-base">
                        <Calendar className="size-4 text-slate-500" />
                        Monthly trends
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="px-4 sm:px-6">
                      {Object.keys(insights.monthlyCounts).length > 0 ? (
                        <div className="space-y-3">
                          {/* Summary */}
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-violet-100 bg-violet-50/60 p-3">
                            <span className="text-sm font-medium text-slate-700">Most active month</span>
                            <ToneBadge tone="violet">
                              {insights.highestMonth}
                            </ToneBadge>
                          </div>
                          {/* Monthly Breakdown */}
                          <div className="space-y-2">
                            {Object.entries(insights.monthlyCounts)
                              .sort(([a], [b]) => {
                                const monthOrder = [
                                  'January', 'February', 'March', 'April', 'May', 'June',
                                  'July', 'August', 'September', 'October', 'November', 'December'
                                ];
                                return monthOrder.indexOf(a) - monthOrder.indexOf(b);
                              })
                              .map(([month, count]) => (
                                <div key={month} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                                  <Dot tone={month === insights.highestMonth ? 'violet' : 'slate'} className="text-sm font-medium text-slate-700">
                                    {month}
                                  </Dot>
                                  <ToneBadge tone="violet" className="shrink-0">
                                    {count} incidents
                                  </ToneBadge>
                                </div>
                              ))}
                          </div>
                        </div>
                      ) : (
                        <EmptyState
                          icon={Calendar}
                          title="No monthly data available"
                          description="Add incidents with dates to see monthly trends"
                        />
                      )}
                    </CardContent>
                  </Card>
                </div>
              );
            })()}
          </div>
          <DialogFooter className="border-t bg-slate-50 p-4 max-sm:[&>button]:h-11 max-sm:[&>button]:text-[15px]">
            <Button
              variant="outline"
              onClick={() => setShowSummaryModal(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* PDF Edit Modal */}
      <Dialog
        open={showPdfEditModal}
        onOpenChange={(open) => { if (!open) setShowPdfEditModal(false); }}
      >
        <DialogContent
          className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl lg:max-w-4xl"
          onInteractOutside={(e) => e.preventDefault()}
        >
          <DialogHeader className="border-b p-4 pt-6 pr-12 sm:p-6 sm:pr-14">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
                <FileText className="size-5" />
              </div>
              <div className="text-left">
                <DialogTitle>Edit PDF report</DialogTitle>
                <DialogDescription>Set the memorandum details and choose which sections to include</DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className="flex-1 space-y-6 overflow-y-auto p-4 sm:p-6">
            {/* Memorandum Details */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-slate-900">Memorandum details</h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="for">FOR:</Label>
                  <Input
                    id="for"
                    name="for"
                    value={pdfReportData.memorandum.for}
                    onChange={(e) => setPdfReportData(prev => ({
                      ...prev,
                      memorandum: { ...prev.memorandum, for: e.target.value }
                    }))}
                    autoComplete="off"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="from">FROM:</Label>
                  <Input
                    id="from"
                    name="from"
                    value={pdfReportData.memorandum.from}
                    onChange={(e) => setPdfReportData(prev => ({
                      ...prev,
                      memorandum: { ...prev.memorandum, from: e.target.value }
                    }))}
                    autoComplete="off"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="memo-date">DATE:</Label>
                  <Input
                    id="memo-date"
                    name="memo-date"
                    value={pdfReportData.memorandum.date}
                    onChange={(e) => setPdfReportData(prev => ({
                      ...prev,
                      memorandum: { ...prev.memorandum, date: e.target.value }
                    }))}
                    autoComplete="off"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="subject">SUBJECT:</Label>
                  <Input
                    id="subject"
                    name="subject"
                    value={pdfReportData.memorandum.subject}
                    autoComplete="off"
                    onChange={(e) => setPdfReportData(prev => ({
                      ...prev,
                      memorandum: { ...prev.memorandum, subject: e.target.value }
                    }))}
                  />
                </div>
              </div>
            </div>
            {/* Section Selection */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-slate-900">Include sections</h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                {Object.entries(pdfReportData.includeSections).map(([section, included]) => (
                  <label
                    key={section}
                    htmlFor={section}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg border bg-white p-3 transition-colors hover:bg-slate-50 has-[:checked]:border-blue-200 has-[:checked]:bg-blue-50/60"
                  >
                    <input
                      type="checkbox"
                      id={section}
                      name={section}
                      checked={included}
                      onChange={(e) => setPdfReportData(prev => ({
                        ...prev,
                        includeSections: {
                          ...prev.includeSections,
                          [section]: e.target.checked
                        }
                      }))}
                      className="size-4 rounded border-slate-300 accent-primary"
                    />
                    <span className="text-sm text-slate-700">
                      {section === 'dataCleaning' && 'Data Cleaning & Categorization'}
                      {section === 'summaryGeneration' && 'Summary Generation'}
                      {section === 'trendAnalysis' && 'Trend & Pattern Analysis'}
                      {section === 'rootCauses' && 'Root Cause & Contributing Factors'}
                      {section === 'recommendations' && 'Actionable Recommendations'}
                      {section === 'riskForecasting' && 'Risk Forecasting'}
                    </span>
                  </label>
                ))}
              </div>
            </div>
            {/* Custom Notes */}
            <div className="space-y-2">
              <Label htmlFor="custom-notes">Custom notes (optional)</Label>
              <Textarea
                id="custom-notes"
                name="custom-notes"
                value={pdfReportData.customNotes}
                onChange={(e) => setPdfReportData(prev => ({
                  ...prev,
                  customNotes: e.target.value
                }))}
                placeholder="Add any additional notes or comments for the report..."
                rows={4}
              />
            </div>
          </div>
          <DialogFooter className="border-t bg-slate-50 p-4 max-sm:[&>button]:h-11 max-sm:[&>button]:text-[15px]">
            <Button
              variant="outline"
              onClick={() => setShowPdfEditModal(false)}
            >
              Cancel
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setShowPdfEditModal(false);
                setShowPdfPreviewModal(true);
              }}
            >
              <Eye />
              Preview
            </Button>
            <Button
              onClick={() => {
                setShowPdfEditModal(false);
                exportIncidentsToPDF();
              }}
            >
              {isGeneratingPdf ? (
                <>
                  <RefreshCw className="animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Download />
                  Generate PDF
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* PDF Preview Modal */}
      <Dialog
        open={showPdfPreviewModal}
        onOpenChange={(open) => { if (!open) setShowPdfPreviewModal(false); }}
      >
        <DialogContent className="flex max-h-[95vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-5xl lg:max-w-5xl">
          <DialogHeader className="border-b p-4 pt-6 pr-12 sm:p-6 sm:pr-14">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
                <FileText className="size-5" />
              </div>
              <div className="text-left">
                <DialogTitle>PDF report preview</DialogTitle>
                <DialogDescription>Review the report content before generating the PDF</DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className="flex-1 space-y-4 overflow-y-auto bg-canvas p-4 sm:p-6">
            {/* Memorandum Preview */}
            <Card className="gap-0 py-0">
              <CardContent className="p-4 sm:p-5">
                <h3 className="mb-4 text-sm font-bold tracking-wide text-slate-900">MEMORANDUM</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex">
                    <span className="w-20 shrink-0 font-semibold text-slate-600">FOR:</span>
                    <span className="ml-2 min-w-0 break-words text-slate-900 sm:ml-4">{pdfReportData.memorandum.for}</span>
                  </div>
                  <div className="flex">
                    <span className="w-20 shrink-0 font-semibold text-slate-600">FROM:</span>
                    <span className="ml-2 min-w-0 break-words text-slate-900 sm:ml-4">{pdfReportData.memorandum.from}</span>
                  </div>
                  <div className="flex">
                    <span className="w-20 shrink-0 font-semibold text-slate-600">DATE:</span>
                    <span className="ml-2 min-w-0 break-words text-slate-900 sm:ml-4">{pdfReportData.memorandum.date}</span>
                  </div>
                  <div className="flex">
                    <span className="w-20 shrink-0 font-semibold text-slate-600">SUBJECT:</span>
                    <span className="ml-2 min-w-0 break-words text-slate-900 sm:ml-4">{pdfReportData.memorandum.subject}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
            {/* Custom Notes Preview */}
            {pdfReportData.customNotes && (
              <Card className="gap-0 py-0">
                <CardContent className="p-4 sm:p-5">
                  <h3 className="mb-3 text-sm font-semibold text-slate-900">Custom notes</h3>
                  <p className="whitespace-pre-wrap text-sm text-slate-700">{pdfReportData.customNotes}</p>
                </CardContent>
              </Card>
            )}
            {/* Sections Preview */}
            <Card className="gap-0 py-0">
              <CardContent className="p-4 sm:p-5">
                <h3 className="mb-3 text-sm font-semibold text-slate-900">Report sections</h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                  {Object.entries(pdfReportData.includeSections).map(([section, included]) => (
                    <div key={section} className={`flex items-center gap-2 rounded-lg border p-2.5 text-sm ${
                      included
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-rose-200 bg-rose-50 text-rose-800'
                    }`}>
                      {included ? <CheckCircle className="size-4 shrink-0" /> : <X className="size-4 shrink-0" />}
                      <span>
                        {section === 'dataCleaning' && 'Data Cleaning & Categorization'}
                        {section === 'summaryGeneration' && 'Summary Generation'}
                        {section === 'trendAnalysis' && 'Trend & Pattern Analysis'}
                        {section === 'rootCauses' && 'Root Cause & Contributing Factors'}
                        {section === 'recommendations' && 'Actionable Recommendations'}
                        {section === 'riskForecasting' && 'Risk Forecasting'}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
            {/* Data Summary Preview */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <StatCard
                label="Total incidents"
                icon={FileText}
                tone="blue"
                value={incidents.filter(incident => {
                  if (filterStatus !== "all" && incident.status !== filterStatus) return false;
                  if (selectedMonth !== "all") {
                    const incidentMonth = new Date(incident.date).toLocaleString('en-US', { month: 'long' });
                    if (incidentMonth !== selectedMonth) return false;
                  }
                  if (searchTerm) {
                    const searchLower = searchTerm.toLowerCase();
                    return (
                      incident.description?.toLowerCase().includes(searchLower) ||
                      incident.location?.toLowerCase().includes(searchLower) ||
                      incident.incidentType?.toLowerCase().includes(searchLower) ||
                      incident.municipality?.toLowerCase().includes(searchLower)
                    );
                  }
                  return true;
                }).length}
              />
              <StatCard
                label="Reporting period"
                icon={Calendar}
                tone="emerald"
                value={selectedMonth === "all" ? "All Months" : selectedMonth}
              />
              <StatCard
                label="Sections included"
                icon={CheckCircle}
                tone="violet"
                value={Object.keys(pdfReportData.includeSections).filter(key => pdfReportData.includeSections[key]).length}
              />
            </div>
            {/* Detailed Content Preview */}
            <Card className="gap-0 py-0">
              <CardContent className="space-y-3 p-4 sm:p-5">
                <h3 className="text-sm font-semibold text-slate-900">PDF content preview</h3>
                {/* Sample Data Cleaning Section */}
                {pdfReportData.includeSections.dataCleaning && (
                  <div className="rounded-r-lg border-l-4 border-blue-500 bg-slate-50 p-4">
                    <h4 className="mb-1.5 text-sm font-semibold text-slate-900">1. Data Cleaning & Categorization</h4>
                    <p className="text-sm text-slate-600">
                      This report provides a comprehensive analysis of {incidents.filter(incident => {
                        if (filterStatus !== "all" && incident.status !== filterStatus) return false;
                        if (selectedMonth !== "all") {
                          const incidentMonth = new Date(incident.date).toLocaleString('en-US', { month: 'long' });
                          if (incidentMonth !== selectedMonth) return false;
                        }
                        return true;
                      }).length} incidents recorded in the Province of Bataan for {selectedMonth === "all" ? "the reporting period" : selectedMonth} {new Date().getFullYear()}. All entries were reviewed for completeness and accuracy.
                    </p>
                  </div>
                )}
                {/* Sample Summary Generation Section */}
                {pdfReportData.includeSections.summaryGeneration && (
                  <div className="rounded-r-lg border-l-4 border-blue-500 bg-slate-50 p-4">
                    <h4 className="mb-1.5 text-sm font-semibold text-slate-900">2. Summary Generation</h4>
                    <p className="text-sm text-slate-600">
                      Municipality breakdown table with incident counts and detailed breakdowns by incident type. Dynamic summary content based on actual data analysis.
                    </p>
                  </div>
                )}
                {/* Sample Trend Analysis Section */}
                {pdfReportData.includeSections.trendAnalysis && (
                  <div className="rounded-r-lg border-l-4 border-blue-500 bg-slate-50 p-4">
                    <h4 className="mb-1.5 text-sm font-semibold text-slate-900">3. Trend & Pattern Analysis</h4>
                    <p className="text-sm text-slate-600">
                      Dynamic trend analysis including temporal patterns, geographic hotspots, and incident type distributions. Statistical analysis of crime patterns and seasonal variations.
                    </p>
                  </div>
                )}
                {/* Sample Root Causes Section */}
                {pdfReportData.includeSections.rootCauses && (
                  <div className="rounded-r-lg border-l-4 border-blue-500 bg-slate-50 p-4">
                    <h4 className="mb-1.5 text-sm font-semibold text-slate-900">4. Root Cause & Contributing Factors</h4>
                    <p className="text-sm text-slate-600">
                      Analysis of socioeconomic factors, vehicular incidents, mental health considerations, and firearms control issues. Inter-agency collaboration recommendations.
                    </p>
                  </div>
                )}
                {/* Sample Recommendations Section */}
                {pdfReportData.includeSections.recommendations && (
                  <div className="rounded-r-lg border-l-4 border-blue-500 bg-slate-50 p-4">
                    <h4 className="mb-1.5 text-sm font-semibold text-slate-900">5. Actionable Recommendations</h4>
                    <p className="text-sm text-slate-600">
                      Enhanced police visibility and patrols, targeted law enforcement operations, technology and infrastructure improvements, and inter-agency collaboration strategies.
                    </p>
                  </div>
                )}
                {/* Sample Risk Forecasting Section */}
                {pdfReportData.includeSections.riskForecasting && (
                  <div className="rounded-r-lg border-l-4 border-blue-500 bg-slate-50 p-4">
                    <h4 className="mb-1.5 text-sm font-semibold text-slate-900">6. Risk Forecasting</h4>
                    <p className="text-sm text-slate-600">
                      Forward-looking assessment of potential high-risk areas and periods based on recent trends, incident density, and seasonality. Suggests proactive deployment and preventive actions.
                    </p>
                  </div>
                )}
                {/* Sample Municipality Table Preview */}
                <div className="rounded-r-lg border-l-4 border-slate-400 bg-slate-50 p-4">
                  <h4 className="mb-2 text-sm font-semibold text-slate-900">Municipality breakdown table</h4>
                  <div className="overflow-x-auto rounded-lg border bg-white">
                    <Table className="text-xs">
                      <TableHeader>
                        <TableRow>
                          <TableHead>Municipality/City</TableHead>
                          <TableHead>Total Incidents</TableHead>
                          <TableHead>Breakdown</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <TableRow>
                          <TableCell>Balanga City</TableCell>
                          <TableCell>15</TableCell>
                          <TableCell>5 Traffic, 3 Theft, 2 Drug-related...</TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>Dinalupihan</TableCell>
                          <TableCell>12</TableCell>
                          <TableCell>4 Traffic, 2 Theft, 1 Drug-related...</TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          <DialogFooter className="border-t bg-slate-50 p-4 max-sm:[&>button]:h-11 max-sm:[&>button]:text-[15px]">
            <Button
              variant="outline"
              onClick={() => setShowPdfPreviewModal(false)}
            >
              Close
            </Button>
            <Button
              onClick={() => {
                setShowPdfPreviewModal(false);
                exportIncidentsToPDF();
              }}
              disabled={isGeneratingPdf}
            >
              {isGeneratingPdf ? (
                <>
                  <RefreshCw className="animate-spin" />
                  Generating PDF...
                </>
              ) : (
                <>
                  <Download />
                  Generate PDF
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Details Modal */}
      <Dialog
        open={showViewModal}
        onOpenChange={(open) => {
          if (!open) {
            setShowViewModal(false);
            setViewingIncident(null);
          }
        }}
      >
        <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl lg:max-w-3xl">
          {/* Header */}
          <DialogHeader className="border-b p-4 pt-6 pr-12 sm:p-6 sm:pr-14">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
                <Eye className="size-5" />
              </div>
              <div className="text-left">
                <DialogTitle>View incident details</DialogTitle>
                <DialogDescription>
                  {viewingIncident && formatAddedAt(viewingIncident)
                    ? `Entered ${formatAddedAt(viewingIncident)}`
                    : "Detailed information about the selected incident report"}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {/* Content */}
          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
            {viewingIncident && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <p className="pt-1 text-xs font-semibold uppercase tracking-wide text-slate-500 sm:hidden">What & when</p>
                <DetailField label="Incident type">
                  <span className="font-semibold">{viewingIncident.incidentType || 'Not specified'}</span>
                </DetailField>

                <DetailField label="Date & time">
                  <span className="font-semibold">{viewingIncident.date || 'Not specified'}</span>
                </DetailField>

                <p className="pt-1 text-xs font-semibold uppercase tracking-wide text-slate-500 sm:hidden">Where</p>
                <DetailField label="Location" className="sm:col-span-2">
                  {viewingIncident.location || 'Not specified'}
                </DetailField>

                <DetailField label="District & municipality">
                  <span className="font-semibold">
                    {viewingIncident.district || 'Not specified'} - {viewingIncident.municipality || 'Not specified'}
                  </span>
                </DetailField>

                <p className="pt-1 text-xs font-semibold uppercase tracking-wide text-slate-500 sm:hidden">Who & details</p>
                <DetailField label="Who" className="sm:col-span-2">
                  {viewingIncident.officer || 'Not specified'}
                </DetailField>

                <DetailField label="Description" className="sm:col-span-2">
                  {viewingIncident.description || 'No description available'}
                </DetailField>

                <DetailField label="Witnesses">
                  {viewingIncident.witnesses || 'No witnesses recorded'}
                </DetailField>

                <DetailField label="Evidence">
                  {viewingIncident.evidence || 'No evidence recorded'}
                </DetailField>

                {/* Action Taken */}
                {(viewingIncident.actionType || viewingIncident.actionDescription || viewingIncident.how) && (
                  <div className="border-t pt-5 sm:col-span-2">
                    <SectionTitle icon={CheckCircle} tone="emerald" title="Action taken" className="mb-4" />
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      <DetailField label="Action type" className="border-emerald-100 bg-emerald-50/50">
                        <span className="whitespace-pre-wrap">{viewingIncident.actionType || 'Not specified'}</span>
                      </DetailField>

                      <DetailField label="Assigned officer" className="border-emerald-100 bg-emerald-50/50">
                        <span className="whitespace-pre-wrap">{viewingIncident.assignedOfficer || 'Not assigned'}</span>
                      </DetailField>
                    </div>

                    {viewingIncident.how && (
                      <DetailField label="How" className="mt-3 border-emerald-100 bg-emerald-50/50">
                        <span className="whitespace-pre-wrap">{viewingIncident.how}</span>
                      </DetailField>
                    )}

                    {viewingIncident.actionDescription && (
                      <DetailField label="Action taken" className="mt-3 min-h-[100px] border-emerald-100 bg-emerald-50/50">
                        <span className="whitespace-pre-wrap">{viewingIncident.actionDescription}</span>
                      </DetailField>
                    )}
                  </div>
                )}

                {/* Link */}
                {viewingIncident.link && (
                  <DetailField label="Related link" className="sm:col-span-2">
                    <a
                      href={viewingIncident.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 break-all font-medium text-primary underline-offset-4 hover:underline"
                    >
                      <Link className="size-3.5 shrink-0" />
                      {viewingIncident.link}
                    </a>
                  </DetailField>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <DialogFooter className="border-t bg-slate-50 p-4 max-sm:[&>button]:h-11 max-sm:[&>button]:text-[15px]">
            <Button
              className="h-11 w-full text-[15px] sm:h-9 sm:w-auto sm:text-sm"
              onClick={() => {
                setShowViewModal(false);
                setViewingIncident(null);
              }}
            >
              <X />
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Incident Modal */}
      <Dialog
        open={showEditModal}
        onOpenChange={(open) => {
          if (!open) {
            setShowEditModal(false);
            setEditingIncident(null);
          }
        }}
      >
        <DialogContent
          className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl lg:max-w-4xl"
          onInteractOutside={(e) => e.preventDefault()}
        >
          {/* Header */}
          <DialogHeader className="border-b p-4 pt-6 pr-12 sm:p-6 sm:pr-14">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
                <Edit className="size-5" />
              </div>
              <div className="text-left">
                <DialogTitle>Edit incident report</DialogTitle>
                <DialogDescription>Update the details of the selected incident report</DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            {editingIncident && (
              <div className="space-y-5 p-4 sm:p-6">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {/* Incident Type */}
                  <div className="space-y-2">
                    <Label htmlFor="edit-incident-type">Incident type *</Label>
                    <div className="relative">
                      <select
                        id="edit-incident-type"
                        name="incidentType"
                        value={editingIncident.incidentType}
                        onChange={(e) => setEditingIncident({...editingIncident, incidentType: e.target.value})}
                        className={nativeSelectClass}
                      >
                        <option value="">Select Incident Type</option>
                        {incidentTypes.map((type, index) => (
                          <option key={index} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    </div>
                  </div>

                  {/* Date */}
                  <div className="space-y-2">
                    <Label htmlFor="edit-date">Date *</Label>
                    <Input
                      id="edit-date"
                      name="date"
                      type="date"
                      value={editingIncident.date}
                      onChange={(e) => setEditingIncident({...editingIncident, date: e.target.value})}
                    />
                  </div>

                  {/* Time */}
                  <div className="space-y-2">
                    <Label htmlFor="edit-time">Time</Label>
                    <Input
                      id="edit-time"
                      name="time"
                      type="time"
                      value={editingIncident.time}
                      onChange={(e) => setEditingIncident({...editingIncident, time: e.target.value})}
                    />
                  </div>

                  {/* District */}
                  <div className="space-y-2">
                    <Label htmlFor="edit-district">District *</Label>
                    <div className="relative">
                      <select
                        id="edit-district"
                        name="district"
                        value={editingIncident.district}
                        onChange={(e) => {
                          const value = e.target.value;
                          const municipalitiesForDistrict = municipalitiesByDistrict[value] || [];
                          const firstMunicipality = municipalitiesForDistrict[0] || "";
                          setEditingIncident({
                            ...editingIncident,
                            district: value,
                            municipality: firstMunicipality
                          });
                        }}
                        className={nativeSelectClass}
                      >
                        <option value="">Select District</option>
                        {districts.map((district, index) => (
                          <option key={index} value={district}>
                            {district}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    </div>
                  </div>

                  {/* Municipality */}
                  <div className="space-y-2">
                    <Label htmlFor="edit-municipality">Municipality *</Label>
                    <div className="relative">
                      <select
                        id="edit-municipality"
                        name="municipality"
                        value={editingIncident.municipality}
                        onChange={(e) => setEditingIncident({...editingIncident, municipality: e.target.value})}
                        className={nativeSelectClass}
                      >
                        <option value="">Select Municipality</option>
                        {(municipalitiesByDistrict[editingIncident.district] || []).map((municipality, index) => (
                          <option key={index} value={municipality}>
                            {municipality}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    </div>
                  </div>
                </div>

                {/* Location */}
                <div className="space-y-2">
                  <Label htmlFor="edit-location">Location *</Label>
                  <Textarea
                    id="edit-location"
                    name="location"
                    value={editingIncident.location}
                    onChange={(e) => setEditingIncident({...editingIncident, location: e.target.value})}
                    placeholder="Enter detailed location..."
                    className="min-h-[100px] resize-y"
                    rows={3}
                  />
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <Label htmlFor="edit-description">Description *</Label>
                  <Textarea
                    id="edit-description"
                    name="description"
                    value={editingIncident.description}
                    onChange={(e) => setEditingIncident({...editingIncident, description: e.target.value})}
                    placeholder="Enter incident description..."
                    className="min-h-[140px] resize-y"
                    rows={5}
                  />
                </div>

                {/* Officer and Additional Info */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="edit-officer">Who</Label>
                    <Textarea
                      id="edit-officer"
                      name="officer"
                      value={editingIncident.officer}
                      onChange={(e) => setEditingIncident({...editingIncident, officer: e.target.value})}
                      placeholder="Persons, vehicles or officers involved"
                      rows={3}
                      className="max-h-60 resize-y"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="edit-link">Related link</Label>
                    <Input
                      id="edit-link"
                      name="link"
                      type="url"
                      value={editingIncident.link}
                      onChange={(e) => setEditingIncident({...editingIncident, link: e.target.value})}
                      placeholder="Enter related link..."
                    />
                  </div>
                </div>

                {/* Witnesses */}
                <div className="space-y-2">
                  <Label htmlFor="edit-witnesses">Witnesses</Label>
                  <Textarea
                    id="edit-witnesses"
                    name="witnesses"
                    value={editingIncident.witnesses}
                    onChange={(e) => setEditingIncident({...editingIncident, witnesses: e.target.value})}
                    placeholder="Enter witness information..."
                    className="min-h-[100px] resize-y"
                    rows={3}
                  />
                </div>

                {/* Evidence */}
                <div className="space-y-2">
                  <Label htmlFor="edit-evidence">Evidence</Label>
                  <Textarea
                    id="edit-evidence"
                    name="evidence"
                    value={editingIncident.evidence}
                    onChange={(e) => setEditingIncident({...editingIncident, evidence: e.target.value})}
                    placeholder="Enter evidence information..."
                    className="min-h-[100px] resize-y"
                    rows={3}
                  />
                </div>

                {/* Action Taken Section */}
                <div className="border-t pt-5">
                  <SectionTitle icon={CheckCircle} tone="emerald" title="Action taken" className="mb-4" />
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="edit-action-type">Action type</Label>
                      <Input
                        id="edit-action-type"
                        name="actionType"
                        type="text"
                        value={editingIncident.actionType}
                        onChange={(e) => setEditingIncident({...editingIncident, actionType: e.target.value})}
                        placeholder="Enter action type..."
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="edit-assigned-officer">Assigned officer</Label>
                      <Input
                        id="edit-assigned-officer"
                        name="assignedOfficer"
                        type="text"
                        value={editingIncident.assignedOfficer}
                        onChange={(e) => setEditingIncident({...editingIncident, assignedOfficer: e.target.value})}
                        placeholder="Enter assigned officer..."
                      />
                    </div>
                  </div>

                  <div className="mt-4 space-y-2">
                    <Label htmlFor="edit-how">How</Label>
                    <Textarea
                      id="edit-how"
                      name="how"
                      value={editingIncident.how || ""}
                      onChange={(e) => setEditingIncident({...editingIncident, how: e.target.value})}
                      placeholder="How did the incident happen?"
                      className="min-h-[100px] resize-y"
                      rows={3}
                    />
                  </div>

                  <div className="mt-4 space-y-2">
                    <Label htmlFor="edit-action-description">Action taken</Label>
                    <Textarea
                      id="edit-action-description"
                      name="actionDescription"
                      value={editingIncident.actionDescription}
                      onChange={(e) => setEditingIncident({...editingIncident, actionDescription: e.target.value})}
                      placeholder="Enter detailed action description..."
                      className="min-h-[120px] resize-y"
                      rows={4}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          {editingIncident && (
            <DialogFooter className="border-t bg-slate-50 p-4 max-sm:[&>button]:h-11 max-sm:[&>button]:text-[15px]">
              <Button
                variant="outline"
                onClick={() => {
                  setShowEditModal(false);
                  setEditingIncident(null);
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={async () => {
                  try {
                    await updateIncident(editingIncident.id, editingIncident);
                    await loadIncidents();
                    setShowEditModal(false);
                    setEditingIncident(null);
                  } catch (error) {
                    console.error('Error updating incident:', error);
                    alert('Error updating incident. Please try again.');
                  }
                }}
              >
                <Save />
                Save changes
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog
        open={Boolean(showDeleteModal && deletingIncident)}
        onOpenChange={(open) => {
          if (!open) {
            setShowDeleteModal(false);
            setDeletingIncident(null);
          }
        }}
      >
        {deletingIncident && (
          <DialogContent className="sm:max-w-md lg:max-w-md">
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-100">
                  <Trash2 className="size-5" />
                </div>
                <div className="text-left">
                  <DialogTitle>Delete incident</DialogTitle>
                  <DialogDescription>
                    Are you sure you want to delete this incident? This action cannot be undone.
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="space-y-1 break-words rounded-xl border bg-slate-50 p-4 text-sm">
              <p className="mb-2 font-semibold text-slate-900">Incident details</p>
              <p className="text-slate-600">
                <span className="font-medium text-slate-800">Type:</span> {deletingIncident.incidentType}
              </p>
              <p className="text-slate-600">
                <span className="font-medium text-slate-800">Location:</span> {deletingIncident.location}
              </p>
              <p className="text-slate-600">
                <span className="font-medium text-slate-800">Date:</span> {deletingIncident.date}
              </p>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeletingIncident(null);
                }}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={async () => {
                  try {
                    await deleteIncident(deletingIncident?.id);
                    await loadIncidents();
                    setShowDeleteModal(false);
                    setDeletingIncident(null);
                  } catch (error) {
                    console.error('Error deleting incident:', error);
                    alert('Error deleting incident. Please try again.');
                  }
                }}
              >
                <Trash2 />
                Delete incident
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
      </div>
    </Layout>
  );
}
