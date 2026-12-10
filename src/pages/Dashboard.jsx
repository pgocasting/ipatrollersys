import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import ExecutiveHub from '../components/ExecutiveHub';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/dialog';
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs';
import { PageHeader, PageBody, ToneBadge } from '../components/app';
import { cn } from '@/lib/utils';
import { Bar } from 'react-chartjs-2';
import { useData } from '../contexts/DataContext';
import { useAuth } from '../contexts/AuthContext';
import { useNotification, NotificationContainer } from '../components/ui/notification';
import { collection, getDocs, query, where, doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { fetchMunicipalWeeklyReport } from '../utils/weeklyReportLoader';
import { dashboardLog, createSectionGroup, CONSOLE_GROUPS } from '../utils/consoleGrouping';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import {
  BarChart3,
  CheckCircle,
  XCircle,
  Target,
  Download,
  PieChartIcon,
  AlertTriangle,
  List,
  Building2,
  MapPin,
  Mountain,
  Shield,
  Pickaxe,
  FileCheck,
  FileText,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  X,
  Database,
  Car,
  Command,
  Radio,
  TrendingUp,
  Activity,
  Calendar,
  Search,
  Filter,
  Clock,
  ArrowUpRight,
  Sparkles,
  Layers,
  Eye,
  ExternalLink,
  AlertCircle,
  ArrowRight,
  Info,
  LayoutDashboard
} from 'lucide-react';

export default function Dashboard({ onLogout, onNavigate, currentPage }) {
  const { 
    summaryStats, 
    ipatrollerData,
    actionReports,
    incidents,
    loading: dataLoading,
    loadDashboardData
  } = useData();
  const { userAccessLevel, userMunicipality, isAdmin } = useAuth();

  // Load dashboard data on mount
  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const currentMonthYearLabel = new Date().toLocaleString('en-US', {
    month: 'long',
    year: 'numeric'
  });

  const normalizeMunicipalityName = (value) => {
    if (value === null || value === undefined) return '';
    return String(value).trim().toLowerCase();
  };

  const getReportDate = (report) => {
    if (!report) return null;

    const candidate =
      report.when ??
      report.date ??
      report.createdAt ??
      report.updatedAt ??
      report.timestamp ??
      report.time;

    if (!candidate) return null;

    if (candidate instanceof Date) return candidate;

    if (typeof candidate?.toDate === 'function') {
      const d = candidate.toDate();
      return d instanceof Date && !Number.isNaN(d.getTime()) ? d : null;
    }

    if (typeof candidate === 'object') {
      const seconds = candidate.seconds ?? candidate._seconds;
      const nanos = candidate.nanoseconds ?? candidate._nanoseconds;
      if (typeof seconds === 'number') {
        const ms = seconds * 1000 + (typeof nanos === 'number' ? Math.floor(nanos / 1e6) : 0);
        const d = new Date(ms);
        return !Number.isNaN(d.getTime()) ? d : null;
      }
    }

    const d = new Date(candidate);
    return !Number.isNaN(d.getTime()) ? d : null;
  };

  // Instruction Modal State
  const [showInstructions, setShowInstructions] = useState(false);

  // Show instructions on first visit
  useEffect(() => {
    const hasSeenInstructions = localStorage.getItem('hasSeenDashboardInstructions');
    if (!hasSeenInstructions && userAccessLevel) {
      setShowInstructions(true);
    }
  }, [userAccessLevel]);

  const handleCloseInstructions = () => {
    setShowInstructions(false);
    localStorage.setItem('hasSeenDashboardInstructions', 'true');
  };

  // Use the same municipalities structure as IPatroller
  const municipalitiesByDistrict = {
    "1ST DISTRICT": ["Abucay", "Orani", "Samal", "Hermosa"],
    "2ND DISTRICT": ["Balanga City", "Pilar", "Orion", "Limay"],
    "3RD DISTRICT": ["Bagac", "Dinalupihan", "Mariveles", "Morong"],
  };

  // State for IPatroller data (same as IPatroller page)
  const [ipatrollerPatrolData, setIpatrollerPatrolData] = useState([]);
  const [ipatrollerLoading, setIpatrollerLoading] = useState(false);

  // Generate dates for current month (same as IPatroller)
  const generateDates = (month, year) => {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    return Array.from({ length: daysInMonth }, (_, i) => i + 1);
  };

  // Load patrol data directly from IPatroller's Firebase structure
  const loadIPatrollerData = async () => {
    setIpatrollerLoading(true);
    
    try {
      // Since yesterday (Sep 30) data is in September, we need to load from September 2025
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayMonth = yesterday.getMonth(); // September = 8
      const yesterdayYear = yesterday.getFullYear(); // 2025
      const monthYearId = `${String(yesterdayMonth + 1).padStart(2, "0")}-${yesterdayYear}`;
      
      const dashboardGroup = createSectionGroup(CONSOLE_GROUPS.DASHBOARD, false);
      dashboardGroup.log('📅 Yesterday was', yesterday.toDateString());
      dashboardGroup.log('📅 Loading IPatroller data for', monthYearId, '(yesterday\'s month)');
      dashboardGroup.log('📅 Firebase path:', `patrolData/${monthYearId}/municipalities`);
      
      // Load from the same Firebase path as IPatroller
      const municipalitiesRef = collection(db, 'patrolData', monthYearId, 'municipalities');
      const querySnapshot = await getDocs(municipalitiesRef);
      
      const firestoreData = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        if (data) {
          firestoreData.push({
            id: doc.id,
            ...data
          });
        }
      });

      dashboardGroup.log('📊 Loaded', firestoreData.length, 'municipalities from Firebase');
      dashboardGroup.log('📊 Raw Firebase data:', firestoreData);

      // Create complete data structure (same as IPatroller)
      const selectedDates = generateDates(yesterdayMonth, yesterdayYear);
      const allMunicipalitiesData = [];
      
      Object.entries(municipalitiesByDistrict).forEach(([district, municipalities]) => {
        municipalities.forEach((municipality) => {
          // Check if this municipality has data in Firestore
          const existingData = firestoreData.find(item => 
            item.municipality === municipality && item.district === district
          );
          
          if (existingData) {
            // Check if the existing data has any actual values (not all zeros/nulls)
            const hasActualData = existingData.data && existingData.data.some(val => val !== null && val !== undefined && val !== 0);
            
            if (hasActualData) {
              // Use Firestore data if it has actual patrol counts
              allMunicipalitiesData.push(existingData);
            } else {
              // Even if data exists in Firestore, if it's all zeros/nulls, treat as "No Entry"
              const dailyData = selectedDates.map(() => null);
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
            const dailyData = selectedDates.map(() => null);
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

      setIpatrollerPatrolData(allMunicipalitiesData);
      dashboardGroup.log('✅ IPatroller data loaded successfully');
      dashboardGroup.end();
      
    } catch (error) {
      dashboardLog('❌ Error loading IPatroller data:', error, 'error');
      // Create fallback data for yesterday's month
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const selectedDates = generateDates(yesterday.getMonth(), yesterday.getFullYear());
      const fallbackData = [];
      
      Object.entries(municipalitiesByDistrict).forEach(([district, municipalities]) => {
        municipalities.forEach((municipality) => {
          const dailyData = selectedDates.map(() => null);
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
          fallbackData.push(itemData);
        });
      });
      
      setIpatrollerPatrolData(fallbackData);
    } finally {
      setIpatrollerLoading(false);
    }
  };

  // Create sample IPatroller data for testing
  const createSampleIPatrollerData = () => {
    dashboardLog('🧪 Creating sample IPatroller data...');
    
    // Use yesterday's month for sample data
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayMonth = yesterday.getMonth();
    const yesterdayYear = yesterday.getFullYear();
    const selectedDates = generateDates(yesterdayMonth, yesterdayYear);
    
    const sampleData = [];
    
    Object.entries(municipalitiesByDistrict).forEach(([district, municipalities]) => {
      municipalities.forEach((municipality, index) => {
        // Create sample data with some municipalities having high patrol counts yesterday
        const dailyData = selectedDates.map((day, dayIndex) => {
          // For yesterday (Sept 30 = index 29), create varied data
          if (dayIndex === 29) { // Yesterday's index
            // Make some municipalities active (>=5) and some inactive (<5)
            if (index % 3 === 0) return 8; // Every 3rd municipality: Active
            if (index % 3 === 1) return 3; // Every 3rd municipality: Inactive  
            return null; // Every 3rd municipality: No Entry (Inactive)
          }
          // For other days, create random data
          return Math.floor(Math.random() * 10);
        });
        
        const totalPatrols = dailyData.reduce((sum, val) => sum + (val || 0), 0);
        const activeDays = dailyData.filter(val => val >= 5).length;
        const inactiveDays = dailyData.filter(val => val !== null && val < 5).length;
        const activePercentage = dailyData.length > 0 ? Math.round((activeDays / dailyData.length) * 100) : 0;
        
        const itemData = {
          id: `${district}-${municipality}`,
          municipality,
          district,
          data: dailyData,
          totalPatrols,
          activeDays,
          inactiveDays,
          activePercentage,
        };
        
        sampleData.push(itemData);
      });
    });
    
    setIpatrollerPatrolData(sampleData);
    dashboardLog('✅ Sample IPatroller data created:', sampleData.length, 'municipalities');
    dashboardLog('📊 Sample data preview:', sampleData.slice(0, 3));
  };

  const [selectedTimePeriod, setSelectedTimePeriod] = useState('weekly');
  const [expandedLocations, setExpandedLocations] = useState({});
  const { notifications, showSuccess, showError, removeNotification } = useNotification();
  
  // Executive Hub Tab & Filter States
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'ipatroller' | 'commandcenter' | 'incidents'
  const [ipatrollerSearch, setIpatrollerSearch] = useState('');
  const [ipatrollerDistrictFilter, setIpatrollerDistrictFilter] = useState('ALL');
  const [ipatrollerStatusFilter, setIpatrollerStatusFilter] = useState('ALL');

  const [commandCenterSearch, setCommandCenterSearch] = useState('');
  const [commandCenterDistrictFilter, setCommandCenterDistrictFilter] = useState('ALL');

  const [incidentsSearch, setIncidentsSearch] = useState('');
  const [incidentsTypeFilter, setIncidentsTypeFilter] = useState('ALL');
  const [incidentsSeverityFilter, setIncidentsSeverityFilter] = useState('ALL');

  // Command Center data states
  const [realCommandCenterData, setRealCommandCenterData] = useState({
    barangays: [],
    concernTypes: [],
    weeklyReports: [],
    totalBarangays: 0,
    totalConcernTypes: 0,
    totalReports: 0
  });
  const [isLoadingCommandCenter, setIsLoadingCommandCenter] = useState(false);

  // Helper to calculate total yesterday patrols across all municipalities
  const getTotalYesterdayPatrols = () => {
    if (!ipatrollerPatrolData || ipatrollerPatrolData.length === 0) return 0;
    const { dayIndex: referenceIndex } = getDashboardReferenceDate();
    return ipatrollerPatrolData.reduce((sum, item) => {
      if (item.data && Array.isArray(item.data) && referenceIndex >= 0 && referenceIndex < item.data.length) {
        return sum + (Number(item.data[referenceIndex]) || 0);
      }
      return sum;
    }, 0);
  };

  // Helper to get unique recent incidents sorted by date
  const getRecentIncidentsList = () => {
    const dataToUse = realIncidentsData.length > 0 ? realIncidentsData : incidents || [];
    const uniqueIncidents = dataToUse.reduce((acc, incident) => {
      const existingIndex = acc.findIndex(existing => existing.id === incident.id);
      if (existingIndex === -1) {
        acc.push(incident);
      } else {
        const existing = acc[existingIndex];
        const existingTime = existing.updatedAt || existing.createdAt || '';
        const newTime = incident.updatedAt || incident.createdAt || '';
        if (newTime > existingTime) {
          acc[existingIndex] = incident;
        }
      }
      return acc;
    }, []);

    return uniqueIncidents.sort((a, b) => {
      const dateA = getReportDate(a) || new Date(0);
      const dateB = getReportDate(b) || new Date(0);
      return dateB - dateA;
    });
  };

  // Fetch real Command Center data from Firebase
  const fetchCommandCenterData = async () => {
    const commandCenterGroup = createSectionGroup(CONSOLE_GROUPS.COMMAND_CENTER, false);
    commandCenterGroup.log('🔄 Dashboard fetchCommandCenterData called:', {
      userAccessLevel,
      userMunicipality
    });
    
    setIsLoadingCommandCenter(true);
    commandCenterGroup.log('📡 Starting Command Center data fetch...');
    try {
      // Fetch barangays for the user's municipality
      // Command center users should see all barangays from their municipality
      const barangaysQuery = userMunicipality 
        ? query(collection(db, 'barangays'), where('municipality', '==', userMunicipality))
        : collection(db, 'barangays');
      const barangaysSnapshot = await getDocs(barangaysQuery);
      const barangays = barangaysSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      commandCenterGroup.log(`📍 Loaded ${barangays.length} barangays from Firebase for ${userMunicipality || 'all municipalities'}`);
      
      // Log barangays by municipality for verification
      const barangaysByMunicipality = {};
      barangays.forEach(b => {
        const muni = b.municipality || 'Unknown';
        if (!barangaysByMunicipality[muni]) {
          barangaysByMunicipality[muni] = [];
        }
        barangaysByMunicipality[muni].push(b.name || b.barangay);
      });
      commandCenterGroup.log('📍 Barangays by Municipality:', Object.entries(barangaysByMunicipality).map(([m, bs]) => `${m}: ${bs.length}`).join(', '));
      
      // Log all barangay names for debugging
      if (userMunicipality) {
        commandCenterGroup.log(`📍 ${userMunicipality} Barangays:`, barangays.map(b => b.name || b.barangay).join(', '));
      }

      // Fetch ALL concern types (not filtered by municipality for command-center dashboard)
      const concernTypesQuery = collection(db, 'concernTypes');
      const concernTypesSnapshot = await getDocs(concernTypesQuery);
      const concernTypes = concernTypesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      commandCenterGroup.log(`📋 Loaded ${concernTypes.length} concern types from Firebase`);

      // Fetch weekly reports from nested structure for March-September 2025 only
      // OPTIMIZED: Load data in parallel using Promise.all
      const weeklyReports = [];
      const currentYear = new Date().getFullYear();
      const monthsToLoad = ['March', 'April', 'May', 'June', 'July', 'August', 'September'];
      
      // Load data only for user's municipality (or all if no municipality specified)
      const municipalitiesToLoad = userMunicipality 
        ? [userMunicipality] 
        : Object.values(municipalitiesByDistrict).flat();
      
      commandCenterGroup.log('📅 Loading Command Center data for months:', monthsToLoad);
      commandCenterGroup.log('🏘️ Loading data for municipality:', userMunicipality || 'all municipalities');
      commandCenterGroup.log('⚡ Using parallel loading for faster performance...');
      
      // Create all promises for parallel loading
      const loadPromises = [];
      
      for (const municipality of municipalitiesToLoad) {
        for (const month of monthsToLoad) {
          const monthYear = `${month}_${currentYear}`;
          
          // Add promise to array
          loadPromises.push(
            fetchMunicipalWeeklyReport(db, municipality, monthYear)
              .then(report => {
                if (report.success && report.data) {
                  return {
                    id: `${municipality}_${monthYear}`,
                    municipality,
                    month,
                    year: currentYear,
                    ...report.data
                  };
                }
                return null;
              })
              .catch(error => {
                commandCenterGroup.error(`❌ Error loading ${month} ${currentYear} for ${municipality}:`, error);
                return null;
              })
          );
        }
      }
      
      // Load all data in parallel
      commandCenterGroup.log(`⚡ Loading ${loadPromises.length} documents in parallel...`);
      const results = await Promise.all(loadPromises);
      
      // Filter out null results and add to weeklyReports
      results.forEach(result => {
        if (result) {
          weeklyReports.push(result);
        }
      });
      
      commandCenterGroup.log(`✅ Loaded ${weeklyReports.length} documents successfully`);

      // Calculate totals from actual weekly report data (monthly counts from Command Center table)
      // This counts ALL individual reports from each barangay on each date
      let totalReports = 0;
      let reportBreakdown = {}; // For debugging
      
      weeklyReports.forEach(report => {
        if (report.weeklyReportData) {
          const monthKey = `${report.month} ${report.year}`;
          if (!reportBreakdown[monthKey]) {
            reportBreakdown[monthKey] = 0;
          }
          
          Object.entries(report.weeklyReportData).forEach(([dateKey, dateEntries]) => {
            if (Array.isArray(dateEntries)) {
              // Log if multiple barangays on same date
              if (dateEntries.length > 1) {
                commandCenterGroup.log(`📅 ${dateKey}: ${dateEntries.length} barangays reported (${dateEntries.map(e => e.barangay).join(', ')})`);
              }
              
              dateEntries.forEach(entry => {
                // Sum up the weekly counts (week1, week2, week3, week4) from each entry
                // Each entry represents one barangay's reports for that date
                const week1 = parseInt(entry.week1) || 0;
                const week2 = parseInt(entry.week2) || 0;
                const week3 = parseInt(entry.week3) || 0;
                const week4 = parseInt(entry.week4) || 0;
                const entryTotal = week1 + week2 + week3 + week4;
                
                totalReports += entryTotal;
                reportBreakdown[monthKey] += entryTotal;
              });
            }
          });
        }
      });
      
      commandCenterGroup.log('📊 Total Reports Breakdown by Month:', reportBreakdown);

      commandCenterGroup.log('📊 Command Center data loaded:', {
        barangays: barangays.length,
        concernTypes: concernTypes.length,
        weeklyReports: weeklyReports.length,
        totalReports
      });

      setRealCommandCenterData({
        barangays,
        concernTypes,
        weeklyReports,
        totalBarangays: barangays.length,
        totalConcernTypes: concernTypes.length,
        totalReports
      });

      commandCenterGroup.log('✅ Command Center data fetch completed successfully');
      commandCenterGroup.end();

    } catch (error) {
      commandCenterGroup.error('❌ Error fetching Command Center data:', error);
      commandCenterGroup.error('Error details:', error.message, error.stack);
      commandCenterGroup.end();
      // Show error notification
      showError(`Failed to load Command Center data: ${error.message}`);
      // Set empty data on error
      setRealCommandCenterData({
        barangays: [],
        concernTypes: [],
        weeklyReports: [],
        totalBarangays: 0,
        totalConcernTypes: 0,
        totalReports: 0
      });
    } finally {
      setIsLoadingCommandCenter(false);
    }
  };

  // Load Command Center data when component mounts or user changes (non-blocking)
  useEffect(() => {
    // Load in background without blocking UI
    setTimeout(() => {
      fetchCommandCenterData();
    }, 150);
  }, [userAccessLevel, userMunicipality, isAdmin]);

  // Auto-refresh Command Center data every 60 seconds
  useEffect(() => {
    const refreshInterval = setInterval(() => {
      dashboardLog('🔄 Auto-refreshing Command Center data...');
      fetchCommandCenterData();
    }, 60000); // 60 seconds

    return () => clearInterval(refreshInterval);
  }, [userAccessLevel, userMunicipality]);

  // Load IPatroller data when component mounts (non-blocking)
  useEffect(() => {
    dashboardLog('🚀 Component mounted, loading IPatroller data in background...');
    // Load in background without blocking UI
    setTimeout(() => {
      loadIPatrollerData();
    }, 0);
  }, []);

  const handleLogout = async () => {
    try {
      onLogout();
    } catch (error) {
      dashboardLog('Logout error:', error, 'error');
    }
  };

  // Get yesterday's date for display
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayFormatted = yesterday.toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });

  // Calculate activity data with fallback sample data
  const getActivityData = (period) => {
    const now = new Date();
    
    if (period === 'monthly') {
      // Calculate monthly data from IPatroller, Action Reports, and Incidents
      const monthlyData = Array(12).fill(0);
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      
      // Add IPatroller data
      if (ipatrollerData && ipatrollerData.length > 0) {
        ipatrollerData.forEach(item => {
          if (item.lastActive) {
            const date = new Date(item.lastActive);
            const monthIndex = date.getMonth();
            monthlyData[monthIndex] += item.totalPatrols || 0;
          }
        });
      }
      
      // Add Action Reports data
      if (actionReports && actionReports.length > 0) {
        actionReports.forEach(report => {
          if (report.dateReported) {
            const date = new Date(report.dateReported);
            const monthIndex = date.getMonth();
            monthlyData[monthIndex] += 1;
          }
        });
      }
      
      // Add Incidents data
      if (incidents && incidents.length > 0) {
        incidents.forEach(incident => {
          if (incident.dateReported) {
            const date = new Date(incident.dateReported);
            const monthIndex = date.getMonth();
            monthlyData[monthIndex] += 1;
          }
        });
      }
      
      // If no real data, use sample data
      const hasData = monthlyData.some(val => val > 0);
      if (!hasData) {
        const sampleMonthlyData = [320, 280, 350, 290, 410, 380, 340, 360, 300, 330, 370, 310];
        monthlyData.splice(0, 12, ...sampleMonthlyData);
      }
      
      return {
        labels: monthNames,
        datasets: [
          {
            label: 'Monthly Activity',
            data: monthlyData,
            backgroundColor: [
              '#3B82F6', '#10B981', '#F59E0B', '#EF4444',
              '#8B5CF6', '#06B6D4', '#84CC16', '#F97316',
              '#EC4899', '#6366F1', '#14B8A6', '#F43F5E'
            ],
          },
        ],
      };
    } else {
      // Calculate weekly data
      const weeklyData = Array(7).fill(0);
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - now.getDay());
      
      // Add IPatroller data for this week
      if (ipatrollerData && ipatrollerData.length > 0) {
        ipatrollerData.forEach(item => {
          if (item.lastActive) {
            const date = new Date(item.lastActive);
            if (date >= startOfWeek) {
              const dayIndex = date.getDay();
              weeklyData[dayIndex] += item.totalPatrols || 0;
            }
          }
        });
      }
      
      // Add Action Reports for this week
      if (actionReports && actionReports.length > 0) {
        actionReports.forEach(report => {
          if (report.dateReported) {
            const date = new Date(report.dateReported);
            if (date >= startOfWeek) {
              const dayIndex = date.getDay();
              weeklyData[dayIndex] += 1;
            }
          }
        });
      }
      
      // Add Incidents for this week
      if (incidents && incidents.length > 0) {
        incidents.forEach(incident => {
          if (incident.dateReported) {
            const date = new Date(incident.dateReported);
            if (date >= startOfWeek) {
              const dayIndex = date.getDay();
              weeklyData[dayIndex] += 1;
            }
          }
        });
      }
      
      // If no real data, use sample data
      const hasData = weeklyData.some(val => val > 0);
      if (!hasData) {
        const sampleWeeklyData = [45, 52, 38, 61, 42, 35, 48];
        weeklyData.splice(0, 7, ...sampleWeeklyData);
      }
      
      return {
        labels: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        datasets: [
          {
            label: 'Weekly Activity',
            data: weeklyData,
            backgroundColor: [
              '#3B82F6', '#10B981', '#F59E0B', '#EF4444',
              '#8B5CF6', '#06B6D4', '#84CC16'
            ],
          },
        ],
      };
    }
  };

  const DAILY_ACTIVE_COUNT = 14;
  const DAILY_WARNING_COUNT = 13;
  const DAILY_INACTIVE_MAX = 12;

  const getDashboardReferenceDate = () => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const dayIndex = yesterday.getDate() - 1;
    return { date: yesterday, dayIndex };
  };

  // Calculate active/inactive municipalities based on today's data (using IPatroller data)
  const calculateActiveInactiveCounts = () => {
    if (!ipatrollerPatrolData || ipatrollerPatrolData.length === 0) {
      dashboardLog('⚠️ No ipatrollerPatrolData for counting');
      return { activeCount: 0, warningCount: 0, inactiveCount: 0, totalMunicipalities: 0 };
    }

    const { date: referenceDate, dayIndex: referenceIndex } = getDashboardReferenceDate();

    dashboardLog('📊 Calculating counts for', referenceDate.toDateString(), 'at index', referenceIndex);
    dashboardLog('📊 Processing', ipatrollerPatrolData.length, 'municipalities');

    let activeCount = 0;
    let warningCount = 0;
    let inactiveCount = 0;

    ipatrollerPatrolData.forEach(item => {
      let patrolsCount = 0;
      
      if (item.data && Array.isArray(item.data) && referenceIndex >= 0 && referenceIndex < item.data.length) {
        const rawValue = item.data[referenceIndex];
        if (rawValue === null || rawValue === undefined) {
          patrolsCount = 0; // Treat "No Entry" as 0
        } else {
          patrolsCount = rawValue;
        }
        dashboardLog(`📊 ${item.municipality}: ${rawValue} → ${patrolsCount >= DAILY_ACTIVE_COUNT ? 'ACTIVE' : patrolsCount === DAILY_WARNING_COUNT ? 'WARNING' : 'INACTIVE'}`);
      } else {
        dashboardLog(`📊 ${item.municipality}: No data at index ${referenceIndex} → INACTIVE`);
      }

      if (patrolsCount >= DAILY_ACTIVE_COUNT) {
        activeCount++;
      } else if (patrolsCount === DAILY_WARNING_COUNT) {
        warningCount++;
      } else {
        inactiveCount++;
      }
    });

    dashboardLog('📊 Final counts - Active:', activeCount, 'Warning:', warningCount, 'Inactive:', inactiveCount);

    return {
      activeCount,
      warningCount,
      inactiveCount,
      totalMunicipalities: ipatrollerPatrolData.length
    };
  };

  const { activeCount, warningCount, inactiveCount, totalMunicipalities } = calculateActiveInactiveCounts();
  const activePercentage = totalMunicipalities > 0 ? (activeCount / totalMunicipalities) * 100 : 0;

  // Debug logging for admin users
  useEffect(() => {
    if (userAccessLevel === 'admin' && ipatrollerPatrolData.length > 0) {
      const { date: referenceDate } = getDashboardReferenceDate();
      dashboardLog('📊 Active/Inactive Counts for', referenceDate.toDateString());
      dashboardLog('✅ Active Municipalities:', activeCount);
      dashboardLog('⚠️ Warning Municipalities:', warningCount);
      dashboardLog('❌ Inactive Municipalities:', inactiveCount);
      dashboardLog('📈 Total Municipalities:', totalMunicipalities);
      dashboardLog('📅 Data Source: IPatroller Firebase data');
    }
  }, [activeCount, warningCount, inactiveCount, totalMunicipalities, ipatrollerPatrolData, userAccessLevel]);

  // Calculate district distribution with fallback data (using IPatroller data source)
  const getDistrictData = () => {
    dashboardLog('📊 getDistrictData - ipatrollerPatrolData:', ipatrollerPatrolData);
    
    const districtCounts = {
      '1ST DISTRICT': 0,
      '2ND DISTRICT': 0,
      '3RD DISTRICT': 0
    };

    // Count active municipalities per district from IPatroller data
    if (ipatrollerPatrolData && ipatrollerPatrolData.length > 0) {
      const { date: referenceDate, dayIndex: referenceIndex } = getDashboardReferenceDate();

      dashboardLog(`📊 Counting active municipalities by district for ${referenceDate.toDateString()}`);

      ipatrollerPatrolData.forEach(item => {
        if (item.district && districtCounts.hasOwnProperty(item.district)) {
          let patrolsCount = 0;
          
          if (item.data && Array.isArray(item.data) && referenceIndex >= 0 && referenceIndex < item.data.length) {
            const rawValue = item.data[referenceIndex];
            if (rawValue === null || rawValue === undefined) {
              patrolsCount = 0;
            } else {
              patrolsCount = rawValue;
            }
          }

          // Count as active if >= 14 patrols
          if (patrolsCount >= DAILY_ACTIVE_COUNT) {
            districtCounts[item.district]++;
            dashboardLog(`✅ ${item.municipality} (${item.district}): Active - adding to district count`);
          } else {
            dashboardLog(`❌ ${item.municipality} (${item.district}): Inactive - not counting`);
          }
        }
      });
    } else {
      dashboardLog('⚠️ No ipatrollerPatrolData, using fallback data');
      // Fallback data when no real data is available
      districtCounts['1ST DISTRICT'] = 3;
      districtCounts['2ND DISTRICT'] = 3;
      districtCounts['3RD DISTRICT'] = 2;
    }

    // If we have data but zero active across all districts, fallback to sample so the pie isn't empty
    let totalActive = Object.values(districtCounts).reduce((sum, count) => sum + count, 0);
    if (ipatrollerPatrolData && ipatrollerPatrolData.length > 0 && totalActive === 0) {
      dashboardLog('⚠️ No active municipalities found, using fallback data for pie chart');
      districtCounts['1ST DISTRICT'] = 3;
      districtCounts['2ND DISTRICT'] = 3;
      districtCounts['3RD DISTRICT'] = 2;
      totalActive = 8;
    }
    
    dashboardLog('📊 District counts:', districtCounts, 'Total active:', totalActive);
    
    // Calculate percentages
    const labels = Object.keys(districtCounts).map(district => {
      const count = districtCounts[district];
      const percentage = totalActive > 0 ? Math.round((count / totalActive) * 100) : 33;
      return `${district} (${percentage}%)`;
    });

    return {
      labels,
      datasets: [
        {
          data: Object.values(districtCounts),
          backgroundColor: [
            '#3B82F6', // 1st District - Blue
            '#10B981', // 2nd District - Emerald
            '#F59E0B', // 3rd District - Amber
          ],
          borderWidth: 2,
          borderColor: '#fff',
        },
      ],
    };
  };

  const districtData = getDistrictData();

  // Get municipality lists for yesterday's data (using IPatroller data source)
  const getMunicipalityLists = () => {
    dashboardLog('🏛️ getMunicipalityLists - ipatrollerPatrolData:', ipatrollerPatrolData);
    
    if (!ipatrollerPatrolData || ipatrollerPatrolData.length === 0) {
      dashboardLog('⚠️ No ipatrollerPatrolData available');
      return {
        active: [],
        warning: [],
        inactive: []
      };
    }

    const { date: referenceDate, dayIndex: referenceIndex } = getDashboardReferenceDate();

    dashboardLog(`📅 Reference date is ${referenceDate.toDateString()}, looking at index ${referenceIndex}`);

    const active = [];
    const warning = [];
    const inactive = [];

    ipatrollerPatrolData.forEach(item => {
      let yesterdayPatrols = 0;
      
      dashboardLog(`🏛️ Processing ${item.municipality}:`, {
        hasData: !!item.data,
        isArray: Array.isArray(item.data),
        dataLength: item.data ? item.data.length : 0,
        referenceIndex,
        rawData: item.data
      });
      
      if (item.data && Array.isArray(item.data) && referenceIndex >= 0 && referenceIndex < item.data.length) {
        const rawValue = item.data[referenceIndex];
        if (rawValue === null || rawValue === undefined) {
          yesterdayPatrols = 0; // Treat "No Entry" as 0 for counting purposes
        } else {
          yesterdayPatrols = rawValue;
        }
        dashboardLog(`📊 ${item.municipality}: Found ${rawValue} (${yesterdayPatrols}) patrols at index ${referenceIndex}`);
      } else {
        dashboardLog(`❌ ${item.municipality}: No data at index ${referenceIndex}`);
      }

      const municipalityInfo = {
        name: item.municipality,
        district: item.district,
        patrols: yesterdayPatrols
      };

      if (yesterdayPatrols >= DAILY_ACTIVE_COUNT) {
        active.push(municipalityInfo);
        dashboardLog(`✅ ${item.municipality}: ACTIVE (${yesterdayPatrols} patrols)`);
      } else if (yesterdayPatrols === DAILY_WARNING_COUNT) {
        warning.push(municipalityInfo);
        dashboardLog(`⚠️ ${item.municipality}: WARNING (${yesterdayPatrols} patrols)`);
      } else {
        inactive.push(municipalityInfo);
        dashboardLog(`❌ ${item.municipality}: INACTIVE (${yesterdayPatrols} patrols)`);
      }
    });

    dashboardLog('📈 Final Lists:', {
      active: active.length,
      inactive: inactive.length,
      activeList: active,
      inactiveList: inactive
    });

    // Sort by district and then by municipality name
    const sortMunicipalities = (a, b) => {
      if (a.district !== b.district) {
        return a.district.localeCompare(b.district);
      }
      return a.name.localeCompare(b.name);
    };

    return {
      active: active.sort(sortMunicipalities),
      warning: warning.sort(sortMunicipalities),
      inactive: inactive.sort(sortMunicipalities)
    };
  };

  const municipalityLists = getMunicipalityLists();

  // If no data is available, create some sample data for testing
  useEffect(() => {
    if (userAccessLevel === 'admin' && (!ipatrollerData || ipatrollerData.length === 0)) {
      dashboardLog('🧪 No real data found, consider using sample data for testing');
      dashboardLog('💡 You can call refreshIPatrollerData() or check if Firebase has data for the current month');
    }
  }, [ipatrollerData, userAccessLevel]);

  // Get district statistics for yesterday's data (using IPatroller data source)
  const getDistrictStats = () => {
    dashboardLog('🏛️ getDistrictStats - ipatrollerPatrolData:', ipatrollerPatrolData);
    
    if (!ipatrollerPatrolData || ipatrollerPatrolData.length === 0) {
      dashboardLog('⚠️ No ipatrollerPatrolData for district stats');
      return [];
    }

    const { date: referenceDate, dayIndex: referenceIndex } = getDashboardReferenceDate();

    dashboardLog(`📊 Calculating district stats for ${referenceDate.toDateString()} at index ${referenceIndex}`);

    const districtStats = {
      '1ST DISTRICT': { active: 0, warning: 0, total: 0, color: 'blue' },
      '2ND DISTRICT': { active: 0, warning: 0, total: 0, color: 'emerald' },
      '3RD DISTRICT': { active: 0, warning: 0, total: 0, color: 'orange' }
    };

    ipatrollerPatrolData.forEach(item => {
      if (item.district && districtStats[item.district]) {
        districtStats[item.district].total++;
        
        let yesterdayPatrols = 0;
        if (item.data && Array.isArray(item.data) && referenceIndex >= 0 && referenceIndex < item.data.length) {
          const rawValue = item.data[referenceIndex];
          if (rawValue === null || rawValue === undefined) {
            yesterdayPatrols = 0;
          } else {
            yesterdayPatrols = rawValue;
          }
        }

        if (yesterdayPatrols >= DAILY_ACTIVE_COUNT) {
          districtStats[item.district].active++;
          dashboardLog(`✅ ${item.municipality} (${item.district}): ACTIVE with ${yesterdayPatrols} patrols`);
        } else if (yesterdayPatrols === DAILY_WARNING_COUNT) {
          districtStats[item.district].warning++;
          dashboardLog(`⚠️ ${item.municipality} (${item.district}): WARNING with ${yesterdayPatrols} patrols`);
        } else {
          dashboardLog(`❌ ${item.municipality} (${item.district}): INACTIVE with ${yesterdayPatrols} patrols`);
        }
      }
    });

    const result = Object.entries(districtStats).map(([district, stats]) => ({
      name: district,
      active: stats.active,
      warning: stats.warning,
      total: stats.total,
      inactive: stats.total - stats.active - stats.warning,
      percentage: stats.total > 0 ? Math.round((stats.active / stats.total) * 100) : 0,
      color: stats.color
    }));

    dashboardLog('📊 District stats calculated:', result);
    return result;
  };

  const districtStats = getDistrictStats();

  // State for real Action Center data
  const [realActionCenterData, setRealActionCenterData] = useState([]);
  const [isLoadingActionCenter, setIsLoadingActionCenter] = useState(false);
  const [lastDataUpdate, setLastDataUpdate] = useState(null);
  
  // State for real Incidents data
  const [realIncidentsData, setRealIncidentsData] = useState([]);
  const [isLoadingIncidents, setIsLoadingIncidents] = useState(false);

  // Fetch real Action Center data from Firebase (same approach as Action Center page)
  const fetchActionCenterData = async () => {
    setIsLoadingActionCenter(true);
    const actionCenterGroup = createSectionGroup(CONSOLE_GROUPS.ACTION_CENTER, false);
    try {
      actionCenterGroup.log('🚀 COMPREHENSIVE ACTION DATA FETCH STARTED');
      const allActionData = [];
      
      // List of possible collection names where action data might be stored (same as Action Center page)
      const possibleCollections = [
        'actionReports',
        'actionCenter', 
        'actions',
        'reports',
        'actionData',
        'departmentActions',
        'pnpActions',
        'agricultureActions',
        'pgEnroActions'
      ];
      
      actionCenterGroup.log('📋 Checking collections:', possibleCollections);
      
      // Check each possible collection (same logic as Action Center page)
      for (const collectionName of possibleCollections) {
        try {
          actionCenterGroup.log(`🔍 Checking collection: ${collectionName}`);
          const collectionRef = collection(db, collectionName);
          const snapshot = await getDocs(collectionRef);
          
          actionCenterGroup.log(`📊 ${collectionName}: ${snapshot.size} documents found`);
          
          if (snapshot.size > 0) {
            snapshot.forEach((doc) => {
              const data = doc.data();
              
              // Handle different data structures (same as Action Center page)
              if (data.data && Array.isArray(data.data)) {
                // Month-based structure with data array
                data.data.forEach((report, index) => {
                  allActionData.push({
                    ...report,
                    sourceCollection: collectionName,
                    sourceDocument: doc.id,
                    sourceType: 'month-based',
                    reportIndex: index
                  });
                });
              } else if (data.actions && Array.isArray(data.actions)) {
                // Actions array structure
                data.actions.forEach((action, index) => {
                  allActionData.push({
                    ...action,
                    sourceCollection: collectionName,
                    sourceDocument: doc.id,
                    sourceType: 'actions-array',
                    reportIndex: index
                  });
                });
              } else if (data.reports && Array.isArray(data.reports)) {
                // Reports array structure
                data.reports.forEach((report, index) => {
                  allActionData.push({
                    ...report,
                    sourceCollection: collectionName,
                    sourceDocument: doc.id,
                    sourceType: 'reports-array',
                    reportIndex: index
                  });
                });
              } else {
                // Individual document structure
                allActionData.push({
                  ...data,
                  id: doc.id,
                  sourceCollection: collectionName,
                  sourceDocument: doc.id,
                  sourceType: 'individual'
                });
              }
            });
          }
        } catch (collectionError) {
          actionCenterGroup.log(`⚠️ Collection ${collectionName} not accessible:`, collectionError.message);
        }
      }
      
      actionCenterGroup.log(`✅ TOTAL RAW ACTION DATA COLLECTED: ${allActionData.length} items`);
      
      // Transform and standardize all collected data (simplified version of Action Center transformation)
      const transformedData = allActionData
        .filter(item => item && (item.what || item.action || item.description))
        .map(item => ({
          id: item.id || `${item.sourceDocument}_${item.reportIndex || 0}`,
          department: item.department || item.dept || 'pnp',
          municipality: item.municipality || item.mun || item.location || null,
          district: item.district || null,
          what: item.what || item.action || item.description || item.activity || null,
          when: item.when || item.date || item.timestamp || null,
          where: item.where || item.place || item.venue || item.location || null,
          actionTaken: item.actionTaken || item.status || item.result || 'Pending',
          sourceCollection: item.sourceCollection,
          sourceDocument: item.sourceDocument,
          sourceType: item.sourceType,
          reportIndex: item.reportIndex
        }));
      
      actionCenterGroup.log('📊 Loaded Action Center data:', transformedData.length, 'records');
      setRealActionCenterData(transformedData);
      setLastDataUpdate(new Date());
      actionCenterGroup.log('✅ Action Center data fetch completed successfully');
      actionCenterGroup.end();
    } catch (error) {
      actionCenterGroup.error('❌ Error loading Action Center data:', error);
      actionCenterGroup.end();
      setRealActionCenterData([]);
    } finally {
      setIsLoadingActionCenter(false);
    }
  };

  // Fetch real Incidents data from Firebase (same approach as Incidents page)
  const fetchIncidentsData = async () => {
    setIsLoadingIncidents(true);
    const incidentsGroup = createSectionGroup(CONSOLE_GROUPS.INCIDENTS, false);
    try {
      incidentsGroup.log('🚀 Loading Incidents data from Firebase');
      const incidentsRef = collection(db, 'incidents');
      const querySnapshot = await getDocs(incidentsRef);
      const incidentsData = [];
      const seenIds = new Set();
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        if (data) {
          // Clean the data when loading from Firestore (same as Incidents page)
          const incidentData = {
            id: doc.id,
            ...data
          };
          
          // Only include non-duplicate incidents (same logic as Incidents page)
          if (!seenIds.has(incidentData.id)) {
            seenIds.add(incidentData.id);
            incidentsData.push(incidentData);
          }
        }
      });
      
      incidentsGroup.log('📊 Loaded Incidents data:', incidentsData.length, 'records');
      incidentsGroup.log('📄 Sample incident data:', incidentsData.slice(0, 2));
      setRealIncidentsData(incidentsData);
      setLastDataUpdate(new Date());
      incidentsGroup.log('✅ Incidents data fetch completed successfully');
      incidentsGroup.end();
    } catch (error) {
      incidentsGroup.error('❌ Error loading Incidents data:', error);
      incidentsGroup.end();
      setRealIncidentsData([]);
    } finally {
      setIsLoadingIncidents(false);
    }
  };

  // Load Action Center data when component mounts and when user changes (non-blocking)
  useEffect(() => {
    // Load in background without blocking UI
    setTimeout(() => {
      fetchActionCenterData();
    }, 100); // Slight delay to prioritize UI rendering
  }, [userAccessLevel, userMunicipality]);

  // Load Incidents data when component mounts and when user changes (non-blocking)
  useEffect(() => {
    // Load in background without blocking UI
    setTimeout(() => {
      fetchIncidentsData();
    }, 200); // Slight delay to prioritize UI rendering
  }, [userAccessLevel, userMunicipality]);

  // Auto-refresh Action Center data every 60 seconds
  useEffect(() => {
    const refreshInterval = setInterval(() => {
        dashboardLog('🔄 Auto-refreshing Action Center data...');
      fetchActionCenterData();
    }, 60000); // 60 seconds

    return () => clearInterval(refreshInterval);
  }, [userAccessLevel, userMunicipality]);

  // Auto-refresh Incidents data every 60 seconds
  useEffect(() => {
    const refreshInterval = setInterval(() => {
        dashboardLog('🔄 Auto-refreshing Incidents data...');
      fetchIncidentsData();
    }, 60000); // 60 seconds

    return () => clearInterval(refreshInterval);
  }, [userAccessLevel, userMunicipality]);

  // Get action breakdown data from real Action Center data
  const getActionBreakdown = () => {
    const dataToUse = realActionCenterData.length > 0 ? realActionCenterData : actionReports || [];
    
    if (dataToUse.length === 0) {
      return {
        types: [
          { name: 'Road Maintenance', count: 0 },
          { name: 'Security Patrol', count: 0 },
          { name: 'Traffic Control', count: 0 },
          { name: 'Emergency Response', count: 0 }
        ],
        locations: [
          { name: 'No data available', count: 0 }
        ]
      };
    }

    // Filter actions by current month and user municipality
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();
    
    const filteredActions = dataToUse.filter(report => {
      // Filter by user's municipality if user is not admin
      if (
        userAccessLevel !== 'admin' &&
        userMunicipality &&
        report.municipality &&
        normalizeMunicipalityName(report.municipality) !== normalizeMunicipalityName(userMunicipality)
      ) {
        return false;
      }
      
      // Filter by current month
      const actionDate = getReportDate(report);
      if (actionDate) {
        return actionDate.getMonth() === currentMonth && actionDate.getFullYear() === currentYear;
      }
      
      return true; // Include actions without date for now
    });

    // Count by action type
    const typeCount = {};
    const municipalityCount = {};

    filteredActions.forEach(report => {
      // Count by action type (using 'what' field)
      const actionType = report.what || 'Other';
      typeCount[actionType] = (typeCount[actionType] || 0) + 1;

      // Use municipality directly from the report data
      const municipality = report.municipality || 'Unknown';
      municipalityCount[municipality] = (municipalityCount[municipality] || 0) + 1;
    });

    // Convert to arrays and sort by count
    const types = Object.entries(typeCount)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count); // Show all types

    const locations = Object.entries(municipalityCount)
      .map(([name, count]) => ({ name, count, municipality: name }))
      .sort((a, b) => b.count - a.count); // Show all municipalities

    return { types, locations };
  };

  // Get municipality-specific illegal activities from real Action Center data
  const getLocationIllegals = (municipalityName) => {
    const dataToUse = realActionCenterData.length > 0 ? realActionCenterData : actionReports || [];
    
    if (dataToUse.length === 0) {
      return [];
    }

    // Filter reports for this specific municipality and current month
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();
    
    const municipalityReports = dataToUse.filter(report => {
      // Filter by municipality
      if (normalizeMunicipalityName(report.municipality) !== normalizeMunicipalityName(municipalityName)) {
        return false;
      }
      
      // Filter by current month
      const actionDate = getReportDate(report);
      if (actionDate) {
        return actionDate.getMonth() === currentMonth && actionDate.getFullYear() === currentYear;
      }
      
      return true; // Include actions without date for now
    });

    // Count by action type for this municipality
    const typeCount = {};
    municipalityReports.forEach(report => {
      const actionType = report.what || 'Other';
      typeCount[actionType] = (typeCount[actionType] || 0) + 1;
    });

    // Convert to array and sort by count
    const result = Object.entries(typeCount)
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count);

    return result;
  };

  // Toggle location expansion
  const toggleLocationExpansion = (locationName) => {
    setExpandedLocations(prev => ({
      ...prev,
      [locationName]: !prev[locationName]
    }));
  };

  // Get current month total actions count
  const getCurrentMonthActionsCount = () => {
    const dataToUse = realActionCenterData.length > 0 ? realActionCenterData : actionReports || [];
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();
    
    const filteredActions = dataToUse.filter(report => {
      // Filter by user's municipality if user is not admin
      if (
        userAccessLevel !== 'admin' &&
        userMunicipality &&
        report.municipality &&
        normalizeMunicipalityName(report.municipality) !== normalizeMunicipalityName(userMunicipality)
      ) {
        return false;
      }
      
      // Filter by current month
      const actionDate = getReportDate(report);
      if (actionDate) {
        return actionDate.getMonth() === currentMonth && actionDate.getFullYear() === currentYear;
      }
      
      return true; // Include actions without date for now
    });
    
    return filteredActions.length;
  };

  // Get current month total incidents count (EXACT same filtering as Incidents page)
  const getCurrentMonthIncidentsCount = () => {
    // Use real incidents data if available, otherwise fall back to DataContext
    const dataToUse = realIncidentsData.length > 0 ? realIncidentsData : incidents || [];
    
    // Remove duplicates by ID, keeping the most recent one (same as Incidents page)
    const uniqueIncidents = dataToUse.reduce((acc, incident) => {
      const existingIndex = acc.findIndex(existing => existing.id === incident.id);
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
    
    // Apply EXACT same filtering logic as Incidents page
    const currentDate = new Date();
    const currentMonth = currentDate.toLocaleString('en-US', { month: 'long' }); // October
    
    // Default filter values (same as Incidents page defaults)
    const filterStatus = "all";
    const filterDistrict = "all";
    const filterMunicipality = userAccessLevel !== 'admin' && userMunicipality ? userMunicipality : "all";
    const searchTerm = "";
    
    const filteredIncidents = uniqueIncidents.filter((incident) => {
      // Filter out incidents with "No description available" (same as Incidents page)
      const hasValidDescription = incident.description && 
                                 incident.description.trim() !== "" && 
                                 incident.description !== "No description available";
      
      const matchesStatus = filterStatus === "all" || incident.status === filterStatus;
      const matchesMonth = incident.month === currentMonth; // Filter by current month only
      const matchesDistrict = filterDistrict === "all" || incident.district === filterDistrict;
      const matchesMunicipality = filterMunicipality === "all" || incident.municipality === filterMunicipality;
      const matchesSearch = searchTerm === "" || 
                           (incident.incidentType && incident.incidentType.toLowerCase().includes(searchTerm.toLowerCase())) ||
                           (incident.location && incident.location.toLowerCase().includes(searchTerm.toLowerCase())) ||
                           (incident.municipality && incident.municipality.toLowerCase().includes(searchTerm.toLowerCase()));
      
      return hasValidDescription && matchesStatus && matchesMonth && matchesDistrict && matchesMunicipality && matchesSearch;
    });
    
    dashboardLog(`📊 Incidents count for ${currentMonth} (same logic as Incidents page):`, filteredIncidents.length);
    
    // Return actual count of filtered incidents (same as Incidents page stats.total)
    return filteredIncidents.length;
  };

  // Get incident breakdown data with current month filtering (EXACT same as Incidents page)
  const getIncidentBreakdown = () => {
    // Use real incidents data if available, otherwise fall back to DataContext
    const dataToUse = realIncidentsData.length > 0 ? realIncidentsData : incidents || [];
    
    if (dataToUse.length === 0) {
      return {
        types: [
          { name: 'Traffic Violation', count: 0 },
          { name: 'Traffic Accident', count: 0 },
          { name: 'Criminal Activity', count: 0 },
          { name: 'Public Disturbance', count: 0 },
          { name: 'Other', count: 0 }
        ],
        severity: [
          { level: 'High', count: 0 },
          { level: 'Medium', count: 0 },
          { level: 'Low', count: 0 }
        ]
      };
    }

    // Remove duplicates by ID, keeping the most recent one (same as Incidents page)
    const uniqueIncidents = dataToUse.reduce((acc, incident) => {
      const existingIndex = acc.findIndex(existing => existing.id === incident.id);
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

    // Apply EXACT same filtering logic as Incidents page
    const currentDate = new Date();
    const currentMonth = currentDate.toLocaleString('en-US', { month: 'long' }); // October
    
    // Default filter values (same as Incidents page defaults)
    const filterStatus = "all";
    const filterDistrict = "all";
    const filterMunicipality = userAccessLevel !== 'admin' && userMunicipality ? userMunicipality : "all";
    const searchTerm = "";
    
    const filteredIncidents = uniqueIncidents.filter((incident) => {
      // Filter out incidents with "No description available" (same as Incidents page)
      const hasValidDescription = incident.description && 
                                 incident.description.trim() !== "" && 
                                 incident.description !== "No description available";
      
      const matchesStatus = filterStatus === "all" || incident.status === filterStatus;
      const matchesMonth = incident.month === currentMonth; // Filter by current month only
      const matchesDistrict = filterDistrict === "all" || incident.district === filterDistrict;
      const matchesMunicipality = filterMunicipality === "all" || incident.municipality === filterMunicipality;
      const matchesSearch = searchTerm === "" || 
                           (incident.incidentType && incident.incidentType.toLowerCase().includes(searchTerm.toLowerCase())) ||
                           (incident.location && incident.location.toLowerCase().includes(searchTerm.toLowerCase())) ||
                           (incident.municipality && incident.municipality.toLowerCase().includes(searchTerm.toLowerCase()));
      
      return hasValidDescription && matchesStatus && matchesMonth && matchesDistrict && matchesMunicipality && matchesSearch;
    });

    dashboardLog(`📊 Filtered incidents for breakdown (${currentMonth}):`, filteredIncidents.length);

    // Count by incident type (using exact field names from Incidents page)
    const typeCount = {};
    const severityCount = { 'High': 0, 'Medium': 0, 'Low': 0 };

    filteredIncidents.forEach(incident => {
      // Count by incident type (same field as Incidents page)
      const incidentType = incident.incidentType || 'Other';
      typeCount[incidentType] = (typeCount[incidentType] || 0) + 1;

      // Count by priority (same field as Incidents page)
      const priority = incident.priority || 'Medium';
      if (severityCount.hasOwnProperty(priority)) {
        severityCount[priority]++;
      } else {
        severityCount['Medium']++; // Default to Medium if unknown
      }
    });

    // Convert to arrays and sort by count
    const types = Object.entries(typeCount)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count); // Show all types

    const severity = Object.entries(severityCount)
      .map(([level, count]) => ({ level, count }))
      .sort((a, b) => {
        const order = { 'High': 3, 'Medium': 2, 'Low': 1 };
        return order[b.level] - order[a.level];
      });

    dashboardLog('📊 Incident breakdown calculated:', { types, severity });
    return { types, severity };
  };

  // Quarry-specific data for quarry-monitoring users
  const getQuarryData = () => {
    // Sample quarry data - in real implementation, this would come from API
    return {
      totalSites: 24,
      activeSites: 18,
      compliantSites: 15,
      violations: 3,
      sites: [
        { name: 'Bagac Quarry Site A', operator: 'Bataan Mining Corp', location: 'Bagac, Bataan', status: 'Active', permitStatus: 'Valid', lastInspection: '2024-01-15', compliance: 'Compliant' },
        { name: 'Morong Quarry Site B', operator: 'Peninsula Aggregates', location: 'Morong, Bataan', status: 'Active', permitStatus: 'Valid', lastInspection: '2024-01-10', compliance: 'Compliant' },
        { name: 'Dinalupihan Quarry C', operator: 'Central Luzon Mining', location: 'Dinalupihan, Bataan', status: 'Inactive', permitStatus: 'Expired', lastInspection: '2023-12-20', compliance: 'Non-Compliant' },
        { name: 'Hermosa Quarry Site D', operator: 'Bataan Stone Works', location: 'Hermosa, Bataan', status: 'Active', permitStatus: 'Valid', lastInspection: '2024-01-12', compliance: 'Compliant' },
        { name: 'Orani Quarry Site E', operator: 'Provincial Quarry Inc', location: 'Orani, Bataan', status: 'Active', permitStatus: 'Pending', lastInspection: '2024-01-08', compliance: 'Under Review' }
      ],
      monthlyProduction: [1200, 1350, 1100, 1400, 1250, 1300, 1450, 1380, 1200, 1320, 1280, 1400],
      complianceHistory: [85, 88, 82, 90, 87, 85, 92, 89, 86, 88, 91, 89]
    };
  };

  const quarryData = getQuarryData();

  // Helper function to get barangays for a specific municipality
  const getBarangaysForMunicipality = (municipality) => {
    const allBarangays = {
      'Hermosa': [
        { name: 'Hermosa Poblacion', municipality: 'Hermosa', district: '1ST DISTRICT', reports: 9, lastReport: '2024-01-15' },
        { name: 'Cataning', municipality: 'Hermosa', district: '1ST DISTRICT', reports: 7, lastReport: '2024-01-14' },
        { name: 'Culis', municipality: 'Hermosa', district: '1ST DISTRICT', reports: 5, lastReport: '2024-01-13' },
        { name: 'Daungan', municipality: 'Hermosa', district: '1ST DISTRICT', reports: 8, lastReport: '2024-01-12' },
        { name: 'Mabiga', municipality: 'Hermosa', district: '1ST DISTRICT', reports: 6, lastReport: '2024-01-11' }
      ],
      'Bagac': [
        { name: 'Bagac Centro', municipality: 'Bagac', district: '1ST DISTRICT', reports: 15, lastReport: '2024-01-15' },
        { name: 'Binuangan', municipality: 'Bagac', district: '1ST DISTRICT', reports: 12, lastReport: '2024-01-14' },
        { name: 'Ibaba', municipality: 'Bagac', district: '1ST DISTRICT', reports: 10, lastReport: '2024-01-13' }
      ],
      'Morong': [
        { name: 'Morong Poblacion', municipality: 'Morong', district: '2ND DISTRICT', reports: 12, lastReport: '2024-01-14' },
        { name: 'Binaritan', municipality: 'Morong', district: '2ND DISTRICT', reports: 8, lastReport: '2024-01-13' },
        { name: 'Nagbalayong', municipality: 'Morong', district: '2ND DISTRICT', reports: 11, lastReport: '2024-01-12' }
      ]
    };
    
    return allBarangays[municipality] || allBarangays['Hermosa'];
  };

  // Helper function to get district breakdown for a specific municipality
  const getDistrictBreakdownForMunicipality = (municipality) => {
    const municipalityDistricts = {
      'Hermosa': [
        { district: '1ST DISTRICT', barangays: 23, reports: 45, percentage: 100 }
      ],
      'Bagac': [
        { district: '1ST DISTRICT', barangays: 14, reports: 38, percentage: 100 }
      ],
      'Morong': [
        { district: '2ND DISTRICT', barangays: 16, reports: 52, percentage: 100 }
      ],
      'Dinalupihan': [
        { district: '3RD DISTRICT', barangays: 18, reports: 41, percentage: 100 }
      ],
      'Orani': [
        { district: '2ND DISTRICT', barangays: 15, reports: 48, percentage: 100 }
      ],
      'Balanga': [
        { district: '1ST DISTRICT', barangays: 25, reports: 67, percentage: 100 }
      ]
    };
    
    return municipalityDistricts[municipality] || municipalityDistricts['Hermosa'];
  };

  // Helper function to get concern types for a specific municipality
  const getConcernTypesForMunicipality = (municipality) => {
    // Real concern types from Command Center system (based on the uploaded images)
    const realConcernTypes = [
      // From first image
      { type: 'BUSINESS ESTABLISHMENT VISITATION', count: 12, color: 'blue' },
      { type: 'BLOOD LETTING ACTIVITY', count: 8, color: 'red' },
      { type: 'ASSIST BRIGADA ESKWELA 2025', count: 15, color: 'green' },
      { type: 'MOTORCADE ASSISTANCE PASASALAMAT', count: 6, color: 'orange' },
      { type: 'BRIGADA ESKWELA MOTORCADE ASSISTANCE', count: 9, color: 'blue' },
      { type: 'LIFELESS BODY FOUND(NATURAL DEATH)', count: 3, color: 'red' },
      { type: 'BASIC LIFE SUPPORT TRAINING', count: 11, color: 'green' },
      { type: 'ASSIST BCDA OCULAR INSPECTION', count: 7, color: 'orange' },
      { type: 'PARTICIPATE TREE PLANTING', count: 14, color: 'green' },
      { type: 'NUCLEAR FREE BATAAN MOVEMENT ASSIST MOTORCADE', count: 5, color: 'blue' },
      { type: 'ASSIST BISITA IGLESIA', count: 8, color: 'purple' },
      { type: 'ASSIST NATIONAL DISASTER RESILIENCY MONTH', count: 10, color: 'orange' },
      { type: 'ASSIST INAUGARATION CEREMONY', count: 4, color: 'blue' },
      { type: 'AOR MONITORING', count: 18, color: 'red' },
      { type: 'FLOOD MONITORING', count: 13, color: 'blue' },
      { type: 'ASSISTED IN RELIEF GOODS DISTRIBUTION', count: 16, color: 'green' },
      
      // From second image
      { type: 'PUBLIC CONSUMPTION OF ALCOHOLIC BEVERAGES', count: 22, color: 'red' },
      { type: 'CURFEW VIOLATIONS', count: 19, color: 'orange' },
      { type: 'STRAY DOGS', count: 25, color: 'red' },
      { type: 'SMOKING IN PUBLIC AREA', count: 31, color: 'red' },
      { type: 'NO BARANGAY TANOD ON DUTY', count: 17, color: 'orange' },
      { type: 'IMPROPER GARBAGE DISPOSAL', count: 28, color: 'green' },
      { type: 'BUSTED STREET LIGHTS', count: 15, color: 'blue' },
      { type: 'ROAD OBSTRUCTIONS', count: 21, color: 'orange' },
      { type: 'OPLAN BAKLAS TARPAULIN', count: 12, color: 'blue' },
      { type: 'ANTI SMOKING VALIDATION', count: 14, color: 'red' },
      { type: 'BROKEN CHANNEL', count: 9, color: 'blue' },
      { type: 'ELECTION UPDATES / NORMAL SITUATION', count: 7, color: 'green' },
      { type: 'DRAINAGE / NOT ELEVATED', count: 11, color: 'blue' },
      { type: 'NO ILLEGAL PARKING/NORMAL STATUS', count: 8, color: 'green' },
      { type: 'VEHICULAR ACCIDENT', count: 6, color: 'red' },
      { type: 'ROAD CLEARING', count: 13, color: 'orange' },
      { type: 'NOTICE OF ILLEGAL OPERATION OF BUSINESS', count: 5, color: 'red' },
      { type: 'ILLEGAL PARKING', count: 16, color: 'orange' },
      { type: 'BARANGAY VISITATION', count: 20, color: 'blue' }
    ];

    // Get top 5 concern types for display (sorted by count)
    const topConcernTypes = realConcernTypes
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
    
    return topConcernTypes;
  };

  // Command Center specific data for command-center users
  const getCommandCenterData = () => {
    // Get current user's municipality (from auth context or default to Hermosa for demo)
    const currentMunicipality = userMunicipality || 'Hermosa';
    
    const commandCenterDataGroup = createSectionGroup(CONSOLE_GROUPS.COMMAND_CENTER, true);
    commandCenterDataGroup.log('📊 getCommandCenterData called:', {
      userAccessLevel,
      userMunicipality: currentMunicipality,
      hasRealData: realCommandCenterData.totalBarangays > 0 || realCommandCenterData.totalConcernTypes > 0,
      realCommandCenterData
    });
    
    // Use real data if available, otherwise fallback to sample data
    if (realCommandCenterData.totalBarangays > 0 || realCommandCenterData.totalConcernTypes > 0) {
      // Calculate barangay reports and last report dates from actual weekly report data
      const barangayStats = {};
      
      realCommandCenterData.weeklyReports.forEach(report => {
        if (report.weeklyReportData) {
          const reportMonth = report.month; // e.g., "March", "April", etc.
          const reportYear = report.year || 2025;
          
          // weeklyReportData structure: { "date": [entries] }
          Object.entries(report.weeklyReportData).forEach(([dateKey, dateEntries]) => {
            if (Array.isArray(dateEntries)) {
              dateEntries.forEach(entry => {
                const barangayName = entry.barangay;
                if (barangayName) {
                  if (!barangayStats[barangayName]) {
                    barangayStats[barangayName] = {
                      totalReports: 0,
                      lastReportDate: null,
                      lastReportMonth: null
                    };
                  }
                  
                  // Count reports from weekly data
                  const week1 = parseInt(entry.week1) || 0;
                  const week2 = parseInt(entry.week2) || 0;
                  const week3 = parseInt(entry.week3) || 0;
                  const week4 = parseInt(entry.week4) || 0;
                  const totalWeeklyReports = week1 + week2 + week3 + week4;
                  
                  // Only count if there are actual reports
                  if (totalWeeklyReports > 0) {
                    barangayStats[barangayName].totalReports += totalWeeklyReports;
                    
                    // Track the most recent report date using the report's month and year
                    // Parse the dateKey (which might be just a day or a full date string)
                    let reportDate;
                    try {
                      // If dateKey is a full date string, use it
                      if (dateKey.includes('-') || dateKey.includes('/')) {
                        reportDate = new Date(dateKey);
                      } else {
                        // Otherwise, construct date from report month/year and dateKey
                        const monthIndex = ['January', 'February', 'March', 'April', 'May', 'June', 
                                          'July', 'August', 'September', 'October', 'November', 'December']
                                          .indexOf(reportMonth);
                        reportDate = new Date(reportYear, monthIndex, parseInt(dateKey) || 1);
                      }
                    } catch (e) {
                      // Fallback: use first day of the report month
                      const monthIndex = ['January', 'February', 'March', 'April', 'May', 'June', 
                                        'July', 'August', 'September', 'October', 'November', 'December']
                                        .indexOf(reportMonth);
                      reportDate = new Date(reportYear, monthIndex, 1);
                    }
                    
                    if (!barangayStats[barangayName].lastReportDate || reportDate > barangayStats[barangayName].lastReportDate) {
                      barangayStats[barangayName].lastReportDate = reportDate;
                      barangayStats[barangayName].lastReportMonth = reportMonth;
                    }
                  }
                }
              });
            }
          });
        }
      });

      // Process real barangays data for display - show ALL barangays with actual stats
      const processedBarangays = realCommandCenterData.barangays.map(barangay => {
        const barangayName = barangay.name || barangay.barangay;
        const stats = barangayStats[barangayName] || { totalReports: 0, lastReportDate: null };
        
        return {
          name: barangayName,
          municipality: barangay.municipality,
          district: barangay.district || '1ST DISTRICT',
          reports: stats.totalReports,
          lastReport: stats.lastReportDate 
            ? stats.lastReportDate.toISOString().split('T')[0]
            : 'No reports'
        };
      }).sort((a, b) => {
        // Sort by district first, then by municipality, then by barangay name
        if (a.district !== b.district) {
          return a.district.localeCompare(b.district);
        }
        if (a.municipality !== b.municipality) {
          return a.municipality.localeCompare(b.municipality);
        }
        return a.name.localeCompare(b.name);
      });
      
      commandCenterDataGroup.log('📊 Processed', processedBarangays.length, 'barangays with stats');

      // Process real concern types data for display with actual counts from weekly reports
      let concernTypesCounts = {};
      realCommandCenterData.weeklyReports.forEach(report => {
        if (report.weeklyReportData) {
          Object.values(report.weeklyReportData).forEach(dateEntries => {
            if (Array.isArray(dateEntries)) {
              dateEntries.forEach(entry => {
                if (entry.concernType) {
                  const week1 = parseInt(entry.week1) || 0;
                  const week2 = parseInt(entry.week2) || 0;
                  const week3 = parseInt(entry.week3) || 0;
                  const week4 = parseInt(entry.week4) || 0;
                  const totalCount = week1 + week2 + week3 + week4;
                  
                  concernTypesCounts[entry.concernType] = (concernTypesCounts[entry.concernType] || 0) + totalCount;
                }
              });
            }
          });
        }
      });

      // Convert to array and show ALL concern types (sorted by count)
      const processedConcernTypes = Object.entries(concernTypesCounts)
        .map(([type, count], index) => {
          const colors = ['green', 'blue', 'red', 'orange', 'purple', 'emerald', 'violet', 'teal', 'rose', 'amber'];
          return {
            type,
            count,
            color: colors[index % colors.length]
          };
        })
        .sort((a, b) => b.count - a.count); // Show ALL, sorted by count (no slice)

      commandCenterDataGroup.log('✅ Command Center data processed successfully');
      commandCenterDataGroup.end();
      return {
        totalBarangays: realCommandCenterData.totalBarangays,
        totalConcernTypes: realCommandCenterData.totalConcernTypes,
        totalReports: realCommandCenterData.totalReports,
        activeDistricts: 1,
        barangays: processedBarangays.length > 0 ? processedBarangays : getBarangaysForMunicipality(currentMunicipality),
        concernTypes: processedConcernTypes.length > 0 ? processedConcernTypes : getConcernTypesForMunicipality(currentMunicipality),
        weeklyStats: {
          week1: 85,
          week2: 92,
          week3: 78,
          week4: 87
        },
        districtBreakdown: getDistrictBreakdownForMunicipality(currentMunicipality)
      };
    }

    // Fallback to sample data
    const municipalityBarangays = {
      'Hermosa': 23,
      'Bagac': 14,
      'Morong': 16,
      'Dinalupihan': 18,
      'Orani': 15,
      'Balanga': 25
    };
    
    const municipalityConcernTypes = {
      'Hermosa': 35,
      'Bagac': 6,
      'Morong': 9,
      'Dinalupihan': 7,
      'Orani': 10,
      'Balanga': 12
    };
    
    const municipalityReports = {
      'Hermosa': 45,
      'Bagac': 38,
      'Morong': 52,
      'Dinalupihan': 41,
      'Orani': 48,
      'Balanga': 67
    };
    
    return {
      totalBarangays: municipalityBarangays[currentMunicipality] || 23,
      totalConcernTypes: municipalityConcernTypes[currentMunicipality] || 35,
      totalReports: municipalityReports[currentMunicipality] || 45,
      activeDistricts: 1,
      barangays: getBarangaysForMunicipality(currentMunicipality),
      concernTypes: getConcernTypesForMunicipality(currentMunicipality),
      weeklyStats: {
        week1: 85,
        week2: 92,
        week3: 78,
        week4: 87
      },
      districtBreakdown: getDistrictBreakdownForMunicipality(currentMunicipality)
    };
  };

  const commandCenterData = getCommandCenterData();

  // REMOVED: No blocking loading screen - show dashboard immediately
  // All data loads in background, individual cards show loading states

  // Get instruction content based on user access level
  const getInstructionContent = () => {
    if (userAccessLevel === 'command-center') {
      return {
        title: 'Welcome to Command Center Dashboard!',
        icon: <Building2 className="w-12 h-12 text-blue-600" />,
        steps: [
          {
            title: 'Dashboard Overview',
            description: 'View total reports, barangays, and concern types across all municipalities (March-September 2025).',
            icon: <BarChart3 className="w-5 h-5 text-blue-600" />
          },
          {
            title: 'All Barangays Section',
            description: 'See complete list of all barangays with their report counts and last report dates.',
            icon: <MapPin className="w-5 h-5 text-emerald-600" />
          },
          {
            title: 'Top Concern Types',
            description: 'Monitor the most reported concern categories with visual progress bars.',
            icon: <AlertTriangle className="w-5 h-5 text-orange-600" />
          },
          {
            title: 'Command Center Page',
            description: 'Navigate to Command Center page to manage weekly reports, barangays, and concern types for your municipality.',
            icon: <FileText className="w-5 h-5 text-violet-600" />
          },
          {
            title: 'Refresh Data',
            description: 'Use the "Refresh Data" button to reload the latest information from the database.',
            icon: <RefreshCw className="w-5 h-5 text-teal-600" />
          }
        ]
      };
    } else if (userAccessLevel === 'admin') {
      return {
        title: 'Welcome to Admin Dashboard!',
        icon: <Shield className="w-12 h-12 text-purple-600" />,
        steps: [
          {
            title: 'Full System Access',
            description: 'You have access to all features including IPatroller data, district statistics, and municipality lists.',
            icon: <CheckCircle className="w-5 h-5 text-green-600" />
          },
          {
            title: 'Data Management',
            description: 'Refresh IPatroller data, create sample data for testing, and monitor all municipalities.',
            icon: <Database className="w-5 h-5 text-blue-600" />
          },
          {
            title: 'Command Center Access',
            description: 'Access Command Center page to manage all municipalities, barangays, and concern types.',
            icon: <Building2 className="w-5 h-5 text-orange-600" />
          }
        ]
      };
    }
    return null;
  };

  const instructionContent = getInstructionContent();

  const isRefreshing = ipatrollerLoading || isLoadingCommandCenter || isLoadingIncidents;

  const handleRefreshAll = () => {
    dashboardLog('🔄 Refreshing all dashboard systems...');
    loadIPatrollerData();
    fetchActionCenterData();
    fetchIncidentsData();
    fetchCommandCenterData();
    showSuccess(`All systems refreshed for ${currentMonthYearLabel}`);
  };

  const dashboardTabs = [
    { value: 'overview', label: 'Overview', short: 'Overview', icon: LayoutDashboard },
    { value: 'ipatroller', label: 'I-Patroller', short: 'Patrol', icon: Car, count: `${activeCount}/12` },
    { value: 'commandcenter', label: 'Command Center', short: 'Command', icon: Building2, count: commandCenterData.totalReports.toLocaleString() },
    { value: 'incidents', label: 'Incidents', short: 'Incidents', icon: AlertTriangle, count: getCurrentMonthIncidentsCount() },
  ];

  return (
    <Layout onLogout={handleLogout} onNavigate={onNavigate} currentPage={currentPage}>
      {/* Getting-started guide */}
      <Dialog
        open={Boolean(showInstructions && instructionContent)}
        onOpenChange={(open) => { if (!open) handleCloseInstructions(); }}
      >
        {instructionContent && (
          <DialogContent className="gap-0 overflow-y-auto p-0 sm:max-w-2xl lg:max-w-2xl">
            <DialogHeader className="border-b p-4 pr-12 sm:p-6">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 ring-1 ring-inset ring-blue-100">
                  {instructionContent.icon}
                </div>
                <div className="min-w-0 text-left">
                  <DialogTitle className="text-lg sm:text-xl">{instructionContent.title}</DialogTitle>
                  <DialogDescription>Quick guide to get you started</DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="space-y-3 p-4 sm:p-6">
              {instructionContent.steps.map((step, index) => (
                <div key={index} className="flex gap-3 rounded-xl border p-3 sm:gap-4 sm:p-4">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-sm font-bold text-slate-700">
                    {index + 1}
                  </div>
                  <div className="min-w-0">
                    <div className="mb-1 flex items-center gap-2">
                      {step.icon}
                      <h3 className="text-sm font-semibold text-slate-900">{step.title}</h3>
                    </div>
                    <p className="text-sm text-muted-foreground">{step.description}</p>
                  </div>
                </div>
              ))}
            </div>

            <DialogFooter className="items-center border-t bg-slate-50 p-4 sm:justify-between">
              <p className="w-full text-center text-xs text-muted-foreground sm:w-auto sm:text-left">You can view this guide anytime from Settings</p>
              <Button onClick={handleCloseInstructions} className="w-full sm:w-auto">Got it, let's start</Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>

      <div className="flex h-full flex-col overflow-hidden">
        <PageHeader
          icon={LayoutDashboard}
          className="max-md:[&_h1+p]:hidden max-md:[&>div>div:first-child]:gap-0 max-md:[&>div>div:nth-child(2)]:hidden"
          eyebrow={
            <>
              <ToneBadge tone="blue" icon={Shield} className="hidden md:inline-flex">1Bataan Command</ToneBadge>
              <ToneBadge tone="emerald" className="hidden md:inline-flex">
                <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />
                Operational
              </ToneBadge>
              <span className="hidden text-xs text-muted-foreground sm:inline">{currentMonthYearLabel}</span>
              {/* Phone-only: month + compact icon actions (top-right of the header) */}
              <span id="dash-phone-month" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-600 sm:hidden">
                <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />
                {currentMonthYearLabel}
              </span>
              <span id="dash-phone-actions" className="absolute right-3 top-2.5 flex items-center gap-1 md:hidden">
                {instructionContent && (
                  <Button variant="ghost" size="icon" onClick={() => setShowInstructions(true)} aria-label="Guide" className="size-10 text-slate-500">
                    <Info className="size-5" />
                  </Button>
                )}
                <Button variant="outline" size="icon" onClick={handleRefreshAll} disabled={isRefreshing} aria-label="Refresh all" className="size-10 bg-white">
                  <RefreshCw className={isRefreshing ? 'size-4 animate-spin' : 'size-4'} />
                </Button>
              </span>
            </>
          }
          title={<><span className="md:hidden">Dashboard</span><span className="hidden md:inline">Unified Provincial Dashboard</span></>}
          description={<span className="hidden sm:inline">I-Patroller operations, Command Center reports and emergency incidents in one place.</span>}
          actions={
            <>
              <div className="hidden h-9 items-center gap-2 rounded-lg border bg-white px-3 text-xs text-muted-foreground md:flex">
                <Calendar className="size-3.5 text-primary" />
                <span>
                  Audit date:{' '}
                  <strong className="font-semibold text-slate-800">
                    {getDashboardReferenceDate().date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </strong>
                </span>
              </div>

              {instructionContent && (
                <Button variant="outline" onClick={() => setShowInstructions(true)} aria-label="Guide" className="hidden md:inline-flex">
                  <Info />
                  <span className="hidden sm:inline">Guide</span>
                </Button>
              )}

              {(!ipatrollerPatrolData || ipatrollerPatrolData.length === 0) && (
                <Button
                  variant="outline"
                  className="hidden md:inline-flex"
                  onClick={() => {
                    createSampleIPatrollerData();
                    showSuccess('Sample IPatroller data populated');
                  }}
                >
                  <FileText />
                  Load sample
                </Button>
              )}

              <Button onClick={handleRefreshAll} disabled={isRefreshing} size="sm" className="hidden h-9 md:inline-flex">
                <RefreshCw className={isRefreshing ? 'animate-spin' : ''} />
                {isRefreshing ? 'Refreshing…' : 'Refresh all'}
              </Button>
            </>
          }
        >
          {userAccessLevel !== 'quarry-monitoring' && (
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              {/* Header tabs (tablet/desktop). Phones use the tiles at the top of the page body instead. */}
              <TabsList className="grid h-auto w-full grid-cols-4 gap-1 sm:flex sm:w-auto sm:max-w-full sm:justify-start sm:gap-0 sm:overflow-x-auto">
                {dashboardTabs.map(({ value, label, short, icon: TabIcon, count }) => (
                  <TabsTrigger
                    key={value}
                    value={value}
                    className="min-w-0 flex-col gap-0.5 px-1 py-1.5 text-[11px] leading-tight sm:flex-none sm:flex-row sm:gap-2 sm:px-3 sm:text-sm"
                  >
                    <TabIcon />
                    <span className="max-w-full truncate sm:hidden">{short}</span>
                    <span className="hidden sm:inline">{label}</span>
                    {count !== undefined && (
                      <span className="rounded bg-slate-200/70 px-1 text-[10px] font-semibold tabular-nums text-slate-600 sm:rounded-md sm:px-1.5 sm:py-0.5">
                        {count}
                      </span>
                    )}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          )}
        </PageHeader>

        {/* Scrollable Content Body */}
        <PageBody className="pt-3 md:pt-6">
          {/* Phones: section tiles moved out of the header (icon, count, short name) */}
          {userAccessLevel !== 'quarry-monitoring' && (
            <div role="tablist" aria-label="Dashboard sections" className="mb-4 grid grid-cols-4 gap-2 md:hidden">
              {dashboardTabs.map(({ value, short, icon: TabIcon, count }) => {
                const active = activeTab === value;
                return (
                  <button
                    key={value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(value)}
                    className={cn(
                      'flex min-w-0 flex-col items-start gap-1.5 rounded-xl border p-2.5 text-left transition-[transform,background-color] duration-150 active:scale-[0.97]',
                      active
                        ? 'border-[#0F766E] bg-[#0F766E] text-white'
                        : 'border-[#ECECEC] bg-white text-neutral-700'
                    )}
                  >
                    <span className={cn('flex size-5 items-center justify-start', active ? 'text-white' : 'text-[#0F766E]')}>
                      <TabIcon className="size-4" />
                    </span>
                    <span className={cn('max-w-full truncate text-base font-extrabold leading-none tabular-nums', active ? 'text-white' : 'text-neutral-900')}>
                      {count ?? 'All'}
                    </span>
                    <span className={cn('max-w-full truncate text-[11px] font-semibold leading-none', active ? 'text-white/80' : 'text-neutral-500')}>
                      {short}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          <ExecutiveHub
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            activeCount={activeCount}
            warningCount={warningCount}
            inactiveCount={inactiveCount}
            totalMunicipalities={totalMunicipalities}
            activePercentage={activePercentage}
            ipatrollerPatrolData={ipatrollerPatrolData}
            getTotalYesterdayPatrols={getTotalYesterdayPatrols}
            getDashboardReferenceDate={getDashboardReferenceDate}
            municipalitiesByDistrict={municipalitiesByDistrict}
            commandCenterData={commandCenterData}
            userMunicipality={userMunicipality}
            getCurrentMonthIncidentsCount={getCurrentMonthIncidentsCount}
            getIncidentBreakdown={getIncidentBreakdown}
            getRecentIncidentsList={getRecentIncidentsList}
            currentMonthYearLabel={currentMonthYearLabel}
            districtStats={districtStats}
            onNavigate={onNavigate}
            ipatrollerSearch={ipatrollerSearch}
            setIpatrollerSearch={setIpatrollerSearch}
            ipatrollerDistrictFilter={ipatrollerDistrictFilter}
            setIpatrollerDistrictFilter={setIpatrollerDistrictFilter}
            commandCenterSearch={commandCenterSearch}
            setCommandCenterSearch={setCommandCenterSearch}
            commandCenterDistrictFilter={commandCenterDistrictFilter}
            setCommandCenterDistrictFilter={setCommandCenterDistrictFilter}
            incidentsSearch={incidentsSearch}
            setIncidentsSearch={setIncidentsSearch}
            incidentsSeverityFilter={incidentsSeverityFilter}
            setIncidentsSeverityFilter={setIncidentsSeverityFilter}
            DAILY_ACTIVE_COUNT={DAILY_ACTIVE_COUNT}
            DAILY_WARNING_COUNT={DAILY_WARNING_COUNT}
            userAccessLevel={userAccessLevel}
            quarryData={quarryData}
          />
        </PageBody>
      </div>
      <NotificationContainer notifications={notifications} onRemove={removeNotification} />
    </Layout>
  );
}
