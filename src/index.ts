// Complete bundle index - includes all components
// Individual imports still recommended for better tree-shaking

// CSS import
import './styles.css';

// Layout Components
export { PageContainer } from './components/PageContainer/PageContainer';
export type { PageContainerProps } from './components/PageContainer/PageContainer';
export { PageHeader } from './components/PageHeader/PageHeader';
export type { PageHeaderProps } from './components/PageHeader/PageHeader';

// Basic Components
export { default as Text } from './components/Text/Text';
export { default as Button } from './components/Button/Button';
export { ButtonReadingFluency } from './components/Button/Button';
export type { ButtonReadingFluencyProps } from './components/Button/Button';
export { default as Badge } from './components/Badge/Badge';
export { default as Alert } from './components/Alert/Alert';
export { default as LatexRenderer } from './components/LatexRenderer/LatexRenderer';
export type { LatexRendererProps } from './components/LatexRenderer/LatexRenderer';
export {
  HtmlMathRenderer,
  processHtmlWithMath,
  sanitizeHtmlForDisplay,
  cleanLatex,
  containsMath,
  stripHtml,
  looksLikeLatex,
  isLikelyMarkdown,
} from './components/HtmlMathRenderer';
export type {
  HtmlMathRendererProps,
  MathPart,
} from './components/HtmlMathRenderer';
export {
  MarkdownMathRenderer,
  protectCurrencyInlineMath,
  reflowDisplayMath,
} from './components/MarkdownMathRenderer';
export type { MarkdownMathRendererProps } from './components/MarkdownMathRenderer';
export { default as DragHandleButton } from './components/DragHandleButton/DragHandleButton';
export type {
  DragHandleButtonProps,
  DragMoveDirection,
} from './components/DragHandleButton/DragHandleButton';
export { default as ResizableDivider } from './components/ResizableDivider/ResizableDivider';
export type { ResizableDividerProps } from './components/ResizableDivider/ResizableDivider';
export {
  useResizableColumns,
  getMaxPanelWidth,
  clampPanelToContainer,
  resolveColumnWidths,
  BANK_MIN_WIDTH,
  RESIZE_KEYBOARD_STEP,
  RESIZE_KEYBOARD_STEP_LARGE,
} from './hooks/useResizableColumns';
export type {
  ResizableDividerHandlers,
  UseResizableColumnsResult,
} from './hooks/useResizableColumns';
export { default as IconButton } from './components/IconButton/IconButton';
export { Tooltip } from './components/Tooltip/Tooltip';
export type { TooltipProps } from './components/Tooltip/Tooltip';
export { TruncatedText } from './components/TruncatedText/TruncatedText';
export type {
  TruncatedTextProps,
  TruncatedTextSize,
  TruncatedTextWeight,
  TruncatedTextTooltipPosition,
} from './components/TruncatedText/TruncatedText';
export { default as IconRoundedButton } from './components/IconRoundedButton/IconRoundedButton';
export { default as NavButton } from './components/NavButton/NavButton';
export { default as SelectionButton } from './components/SelectionButton/SelectionButton';
export { default as CheckBox } from './components/CheckBox/CheckBox';
export { default as ToggleSwitch } from './components/ToggleSwitch/ToggleSwitch';
export type { ToggleSwitchProps } from './components/ToggleSwitch/ToggleSwitch';
export { default as ImageUpload } from './components/ImageUpload/ImageUpload';
export type { ImageUploadProps } from './components/ImageUpload/ImageUpload';
export { default as FileDropzone } from './components/FileDropzone/FileDropzone';
export {
  default as EbookReader,
  EBOOK_MATERIAL_TYPE,
} from './components/EbookReader/EbookReader';
export type {
  EbookReaderProps,
  EbookContent,
  EbookDetails,
  EbookMaterialType,
  EbookNarration,
  EbookNarrationPage,
  EbookNarrationSegment,
  EbookPageChange,
  EbookReaderMode,
  EbookReaderVariant,
} from './components/EbookReader/EbookReader';
export type {
  FileDropzoneProps,
  FileType,
} from './components/FileDropzone/FileDropzone';
export {
  default as CheckboxList,
  CheckboxListItem,
} from './components/CheckBox/CheckboxList';

// CheckboxGroup Component
export {
  CheckboxGroup,
  type CategoryConfig,
  type Item,
} from './components/CheckBoxGroup/CheckBoxGroup';
export { AlertsManager } from './components/AlertManager/AlertsManager';
export { useAlertFormStore } from './components/AlertManager/useAlertForm';
export { AlertsManagerView } from './components/AlertManagerView/AlertsManagerView';
export type {
  AlertViewData,
  RecipientStatus,
} from './components/AlertManagerView/AlertsManagerView';
export type {
  AlertsConfig,
  AlertData,
  RecipientItem,
} from './components/AlertManager/types';
export { AppHeader } from './components/AppHeader/AppHeader';
export type {
  AppHeaderProps,
  AppHeaderUser,
  AppHeaderSessionInfo,
  AppHeaderNotifications,
  AppHeaderBackButton,
} from './components/AppHeader/AppHeader';
export { AppLayout } from './components/AppLayout/AppLayout';
export type {
  AppLayoutProps,
  AppLayoutMenuItem,
} from './components/AppLayout/AppLayout';
export {
  default as Radio,
  RadioGroup,
  RadioGroupItem,
} from './components/Radio/Radio';
export { default as TextArea } from './components/TextArea/TextArea';
export { default as Toast } from './components/Toast/Toast';
export { default as Toaster } from './components/Toast/utils/Toaster';
export { default as Divider } from './components/Divider/Divider';
export { default as useToastStore } from './components/Toast/utils/ToastStore';
export { default as Input } from './components/Input/Input';
export { default as ColorPicker } from './components/ColorPicker/ColorPicker';
export type { ColorPickerProps } from './components/ColorPicker/ColorPicker';
export { default as Search } from './components/Search/Search';
export { default as Chips } from './components/Chips/Chips';
export { default as ProgressBar } from './components/ProgressBar/ProgressBar';
export {
  SimplePieChart,
  LegendRow,
  LegendPieCard,
} from './components/shared/ChartComponents';
export type {
  PieSlice,
  SimplePieChartProps,
} from './components/shared/ChartComponents';
export { RangeGauge, pointerPercent } from './components/RangeGauge/RangeGauge';
export type {
  RangeGaugeProps,
  RangeGaugeZone,
} from './components/RangeGauge/RangeGauge';
export { LevelBar } from './components/LevelBar/LevelBar';
export type { LevelBarProps } from './components/LevelBar/LevelBar';
export { Avatar } from './components/Avatar/Avatar';
export type { AvatarProps } from './components/Avatar/Avatar';
export { ReadOnlyField } from './components/ReadOnlyField/ReadOnlyField';
export type { ReadOnlyFieldProps } from './components/ReadOnlyField/ReadOnlyField';
export { default as ProgressCircle } from './components/ProgressCircle/ProgressCircle';
export { default as Stepper } from './components/Stepper/Stepper';
export { default as Calendar } from './components/Calendar/Calendar';
export { DateTimeInput } from './components/DateTimeInput';
export type { DateTimeInputProps } from './components/DateTimeInput';
export { default as Modal } from './components/Modal/Modal';
export { MicPermissionModalReadingFluency } from './components/Modal/Modal';
export type { MicPermissionModalReadingFluencyProps } from './components/Modal/Modal';
export { MicOffModalReadingFluency } from './components/Modal/Modal';
export type { MicOffModalReadingFluencyProps } from './components/Modal/Modal';
export { AudioPlaybackModalReadingFluency } from './components/Modal/Modal';
export type { AudioPlaybackModalReadingFluencyProps } from './components/Modal/Modal';
export { SuccessModalReadingFluency } from './components/Modal/Modal';
export type { SuccessModalReadingFluencyProps } from './components/Modal/Modal';
export { useMicrophonePermission } from './hooks/useMicrophonePermission';
export type {
  MicrophonePermissionStatus,
  UseMicrophonePermissionReturn,
} from './hooks/useMicrophonePermission';
export { useAudioSpectrum } from './hooks/useAudioSpectrum';
export type { UseAudioSpectrumOptions } from './hooks/useAudioSpectrum';
export { default as CorrectActivityModal } from './components/CorrectActivityModal/CorrectActivityModal';
export type { CorrectActivityModalProps } from './components/CorrectActivityModal/CorrectActivityModal';
export {
  QUESTION_STATUS as CORRECTION_QUESTION_STATUS,
  getQuestionStatusBadgeConfig,
  convertApiResponseToCorrectionData,
} from './utils/studentActivityCorrection';
export type {
  QuestionStatus as CorrectionQuestionStatus,
  StudentQuestion,
  StudentActivityCorrectionData,
  QuestionsAnswersByStudentResponse,
  QuestionCorrection,
  SaveQuestionCorrectionPayload,
  SaveQuestionCommentPayload,
} from './utils/studentActivityCorrection';

// FileAttachment Component
export { default as FileAttachment } from './components/FileAttachment/FileAttachment';
export {
  generateFileId,
  formatFileSize,
} from './components/FileAttachment/FileAttachment';
export type {
  FileAttachmentProps,
  AttachedFile,
} from './components/FileAttachment/FileAttachment';

export { AlertDialog } from './components/AlertDialog/AlertDialog';
export { default as LoadingModal } from './components/LoadingModal/loadingModal';
export { default as AnswerKeyModal } from './components/AnswerKeyModal/AnswerKeyModal';
export type { AnswerKeyModalProps } from './components/AnswerKeyModal/AnswerKeyModal';
export { default as ProgressModal } from './components/ProgressModal/ProgressModal';
export type { ProgressModalProps } from './components/ProgressModal/ProgressModal';
export { default as ScoreCircle } from './components/ScoreCircle/ScoreCircle';
export type {
  ScoreCircleProps,
  ScoreCircleVariant,
} from './components/ScoreCircle/ScoreCircle';
export { default as ImagePreviewCard } from './components/ImagePreviewCard/ImagePreviewCard';
export type { ImagePreviewCardProps } from './components/ImagePreviewCard/ImagePreviewCard';
export { default as NotificationCard } from './components/NotificationCard/NotificationCard';
export { default as CalendarCard } from './components/CalendarCard/CalendarCard';
export type { CalendarCardProps } from './components/CalendarCard/CalendarCard';
export { ThemeToggle } from './components/ThemeToggle/ThemeToggle';

// Choropleth Map Component
export { default as ChoroplethMap } from './components/ChoroplethMap/ChoroplethMap';
export type {
  ChoroplethMapProps,
  RegionData,
  MapBounds,
  LegendItem,
  ColorClass,
  AccessBreakdown,
  AccessBreakdownEntry,
  ChoroplethTier,
  ChoroplethLegendLabels,
  ChoroplethBreakdownLabels,
} from './components/ChoroplethMap/ChoroplethMap.types';
export { CHOROPLETH_TIER } from './components/ChoroplethMap/ChoroplethMap.types';

// Map Data Hook
export { createUseMapData } from './hooks/useMapData';
export type { UseMapDataReturn } from './hooks/useMapData';
export { REPORT_PERIOD, REPORT_MODAL_VARIANT } from './types/common';
export type {
  MapFilters as MapDataFilters,
  MapDataRegion,
  MapDataApiResponse,
  MapDataBounds,
} from './types/mapData';

// Export notification card types
export type {
  NotificationItem,
  NotificationGroup,
} from './components/NotificationCard/NotificationCard';

// Subject Components
export {
  SubjectInfo,
  getSubjectInfo,
  getSubjectIcon,
  getSubjectColorClass,
  getSubjectName,
} from './components/SubjectInfo/SubjectInfo';
export type {
  SubjectData,
  IconProps as SubjectIconProps,
} from './components/SubjectInfo/SubjectInfo';
export { SubjectIcons } from './components/SubjectIcons/SubjectIcons';
export type {
  SubjectIconsProps,
  SubjectIconsItem,
} from './components/SubjectIcons/SubjectIcons';

// Notification Store
export {
  createNotificationStore,
  formatTimeAgo,
} from './store/notificationStore';
export { createUseNotificationStore } from './hooks/useNotificationStore';
export {
  createUseNotifications,
  createNotificationsHook,
} from './hooks/useNotifications';
export { NotificationEntityType } from './types/notifications';
export { questionTypeLabels } from './types/questionTypes';
export type {
  Notification,
  NotificationType,
  BackendNotification,
  BackendNotificationsResponse,
  NotificationsResponse,
  FetchNotificationsParams,
  NotificationApiClient,
} from './types/notifications';
export type {
  NotificationState,
  NotificationActions,
  NotificationStore,
} from './store/notificationStore';

// Global announcements (login modal) — distinct from the bell-icon notifications
export { default as AnnouncementModal } from './components/AnnouncementModal/AnnouncementModal';
export { AnnouncementMessage } from './components/AnnouncementModal/AnnouncementModal';
export type { AnnouncementModalProps } from './components/AnnouncementModal/AnnouncementModal';
export { default as AnnouncementsGate } from './components/AnnouncementModal/AnnouncementsGate';
export type { AnnouncementsGateProps } from './components/AnnouncementModal/AnnouncementsGate';
export { createUseAnnouncements } from './hooks/useAnnouncements';
export type { UseAnnouncementsReturn } from './hooks/useAnnouncements';
export {
  getSeenAnnouncementIds,
  markAnnouncementSeen,
  pruneSeenAnnouncementIds,
  splitTextWithLinks,
  SEEN_ANNOUNCEMENTS_STORAGE_PREFIX,
} from './utils/announcements';
export type {
  Announcement,
  ActiveAnnouncementsResponse,
  AnnouncementsApiClient,
  AnnouncementTextPart,
} from './types/announcements';

// Activity Filters Data Hook (consolidated hook for all filter data)
export {
  createUseActivityFiltersData,
  createActivityFiltersDataHook,
} from './hooks/useActivityFiltersData';
export type {
  UseActivityFiltersDataReturn,
  UseActivityFiltersDataOptions,
} from './hooks/useActivityFiltersData';

// Questions List Hook
export {
  createUseQuestionsList,
  createQuestionsListHook,
} from './hooks/useQuestionsList';
export { CreateActivity } from './components/ActivityCreate/ActivityCreate';
export {
  ActivityType,
  ActivityStatus,
} from './components/ActivityCreate/ActivityCreate';
export type {
  ActivityData,
  BackendFiltersFormat,
  ActivityDraftResponse,
  ActivityPreFiltersInput,
  ActivityCreatePayload,
  ActivityCreateResponse,
  School,
  SchoolYear,
  Class,
  Student,
} from './components/ActivityCreate/ActivityCreate';

// RecommendedLessonCreate Component
export { RecommendedLessonCreate } from './components/RecommendedLessonCreate';
export type {
  LessonBackendFiltersFormat,
  RecommendedLessonDraftResponse,
  RecommendedLessonData,
  RecommendedLessonPreFiltersInput,
  RecommendedLessonCreatePayload,
  RecommendedLessonCreateResponse,
} from './components/RecommendedLessonCreate';
export type { UseQuestionsListReturn } from './hooks/useQuestionsList';
export type {
  Question as QuestionActivity,
  Pagination,
  QuestionsFilterBody,
  QuestionOptionActivity,
  KnowledgeMatrixItemActivity,
  QuestionBankYearActivity,
  PaginationActivity,
  QuestionsListResponseActivity,
} from './types/questions';
export { DIFFICULTY_LEVEL_ENUM, QUESTION_STATUS_ENUM } from './types/questions';

// API Types
export type { BaseApiClient } from './types/api';

// Theme Store
export { useThemeStore } from './store/themeStore';
export type {
  ThemeStore,
  ThemeState,
  ThemeActions,
  LockableThemeMode,
} from './store/themeStore';

// Storage Keys
export { KEYS, FEATURE_FLAGS_KEYS } from './utils/keys';

// DropdownMenu Components
export {
  default as DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  ProfileMenuTrigger,
  ProfileMenuFooter,
  ProfileMenuHeader,
  ProfileMenuInfo,
  ProfileMenuSection,
  MenuLabel,
  DropdownMenuSeparator,
  ProfileToggleTheme,
  ProfileMenuReadingFluencyTrigger,
  ProfileMenuReadingFluencyInfo,
  ProfileMenuReadingFluencyFooter,
} from './components/DropdownMenu/DropdownMenu';

export {
  default as Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableFooter,
  TableCaption,
  TablePagination,
  useTableSort,
} from './components/Table/Table';
export type {
  UseTableSortOptions,
  SortDirection,
  SortMode,
  SortState,
} from './components/Table/Table';
export { default as ColumnFilterMenu } from './components/Table/ColumnFilterMenu';
export { useColumnFilters } from './components/Table/useColumnFilters';
export type {
  ColumnFilterConfig,
  ColumnFilterOption,
  UseColumnFiltersOptions,
  UseColumnFiltersReturn,
} from './components/Table/useColumnFilters';

// Filter Components
export { FilterModal, useTableFilter } from './components/Filter';
export type {
  FilterModalProps,
  FilterConfig,
  UseTableFilterOptions,
  UseTableFilterReturn,
} from './components/Filter';

// SimulatedFilters Components
export {
  SimulatedFiltersModal,
  StudentsFilterSection,
  useUserAccessData as useSimulatedUserAccessData,
  useStudentsFilter as useSimulatedStudentsFilter,
} from './components/SimulatedFilters';
export type {
  SimulatedFilters,
  SimulatedFiltersModalProps,
  SchoolItem as SimulatedSchoolItem,
  SchoolYearItem as SimulatedSchoolYearItem,
  ClassItem as SimulatedClassItem,
  StudentFilterItem,
  StudentGroup,
  UserAccessDataApiResponse as SimulatedUserAccessDataApiResponse,
  StudentsFilterApiResponse as SimulatedStudentsFilterApiResponse,
  StudentsFilterParams,
  UseUserAccessDataState,
  UseUserAccessDataReturn,
  UseStudentsFilterState,
  UseStudentsFilterReturn,
  StudentsFilterSectionProps,
} from './components/SimulatedFilters';

// GeneralOverviewSection Component
export {
  GeneralOverviewSection,
  useGeneralOverview,
} from './components/GeneralOverviewSection';
export type {
  AreaKnowledgePerformance,
  EssayPerformance,
  GeneralOverviewData,
  SubjectItem as GeneralOverviewSubjectItem,
  GeneralOverviewParams,
  GeneralOverviewApiResponse,
  UseGeneralOverviewState,
  UseGeneralOverviewReturn,
  GeneralOverviewSectionProps,
  GeneralOverviewLabels,
} from './components/GeneralOverviewSection';

// AreaKnowledgeSelector Component
export {
  AreaKnowledgeSelector,
  ESSAY_AREA_ID,
} from './components/AreaKnowledgeSelector';
export type { AreaKnowledgeSelectorProps } from './components/AreaKnowledgeSelector';

// SimulatedSubjectMenu Component
export {
  SimulatedSubjectMenu,
  useSimulatedSubjects,
} from './components/SimulatedSubjectMenu';
export type {
  SimulatedSubjectItem,
  SimulatedSubjectsApiResponse,
  UseSimulatedSubjectsState,
  UseSimulatedSubjectsReturn,
  SimulatedSubjectMenuProps,
} from './components/SimulatedSubjectMenu';

// SimulatedStudentRanking Component
export {
  SimulatedStudentRanking,
  SimulatedRankingCard,
} from './components/SimulatedStudentRanking';
export type {
  RankingVariant,
  SimulatedStudentRankingItem,
  SimulatedStudentRankingProps,
  SimulatedRankingCardProps,
} from './components/SimulatedStudentRanking';

// PerformanceDistributionChart Component
export { PerformanceDistributionChart } from './components/PerformanceDistributionChart';
export type {
  SimulatedPerformanceCounters,
  SliceData,
  PerformanceDistributionChartProps,
} from './components/PerformanceDistributionChart';

// SimulatedStudentDetailsModal Component
export {
  SimulatedStudentDetailsModal,
  useSimulatedStudentDetails,
  isStudentSubjectsData,
  isStudentContentsData,
  simulationTypeToActivityFilters,
  SIMULATED_PERFORMANCE_TAG_CONFIG,
  PERFORMANCE_TAG_TO_BADGE_ACTION,
  PerformanceBadgeAction,
  ReportSimulationType,
} from './components/SimulatedStudentDetailsModal';
export type {
  SimulatedPerformanceTag,
  SimulatedPerformanceTagConfig,
  SimulationType,
  StudentDetailsInfo,
  SubjectPerformanceItem,
  StudentContentPerformanceItem,
  StudentSubjectsData,
  StudentContentsData,
  StudentDetailsData,
  ActivityFilters as SimulatedActivityFilters,
  StudentDetailsParams,
  StudentDetailsApiResponse,
  UseSimulatedStudentDetailsState,
  UseSimulatedStudentDetailsReturn,
  SimulatedStudentDetailsModalProps,
} from './components/SimulatedStudentDetailsModal';

// SimulatedContentsPerformance Hook
export { useSimulatedContents } from './components/SimulatedContentsPerformance';
export type {
  SimulatedContentItem,
  ContentsPerformanceData,
  SimulatedContentsParams,
  ContentsPerformanceApiResponse,
  UseSimulatedContentsState,
  UseSimulatedContentsReturn,
} from './components/SimulatedContentsPerformance';

// SimulatedContentDetailsModal Component
export {
  SimulatedContentDetailsModal,
  useSimulatedContentDetails,
} from './components/SimulatedContentDetailsModal';
export type {
  ContentDetailsInfo,
  ContentPerformanceCounters,
  ContentStudentItem,
  ContentStudentsPaginated,
  ContentDetailsData,
  ContentDetailsParams,
  ContentDetailsApiResponse,
  UseSimulatedContentDetailsState,
  UseSimulatedContentDetailsReturn,
  SimulatedContentDetailsModalProps,
} from './components/SimulatedContentDetailsModal';

// EssayCompetencies Components
export {
  EssayCompetenciesTable,
  EssayCompetenceDetailsModal,
  useEssayCompetenciesOverview,
  useEssayCompetenceDetails,
} from './components/EssayCompetencies';
export type {
  EssayCompetencyOverviewItem,
  EssayCompetenciesOverviewData,
  EssayCompetenciesOverviewParams,
  EssayCompetenciesOverviewApiResponse,
  EssayCompetenceInfo,
  EssayCompetenceCounters,
  EssayCompetenceStudentItem,
  EssayCompetenceStudentsPaginated,
  EssayCompetenceDetailsData,
  EssayCompetenceDetailsParams,
  EssayCompetenceDetailsApiResponse,
  UseEssayCompetenciesOverviewState,
  UseEssayCompetenciesOverviewReturn,
  UseEssayCompetenceDetailsState,
  UseEssayCompetenceDetailsReturn,
  EssayCompetenciesTableProps,
  EssayCompetenceDetailsModalProps,
} from './components/EssayCompetencies';

// SimulatedStudentsOverview Hook
export { useSimulatedOverview } from './components/SimulatedStudentsOverview';
export type {
  SimulatedStudentItem,
  SimulatedStudentsPaginated,
  SimulatedOverviewData,
  SimulatedOverviewParams,
  SimulatedOverviewApiResponse,
  UseSimulatedOverviewState,
  UseSimulatedOverviewReturn,
} from './components/SimulatedStudentsOverview';

// EssayStudentDetailsModal Component
export {
  EssayStudentDetailsModal,
  useEssayStudentDetails,
} from './components/EssayStudentDetailsModal';
export type {
  EssayCompetencyPerformance,
  EssayStudentInfo,
  EssayStudentDetailsData,
  EssayStudentDetailsParams,
  EssayStudentDetailsApiResponse,
  UseEssayStudentDetailsState,
  UseEssayStudentDetailsReturn,
  EssayStudentDetailsLabels,
  EssayStudentDetailsModalProps,
} from './components/EssayStudentDetailsModal';

// ActivityFilters Component
export {
  ActivityFilters,
  ActivityFiltersPopover,
} from './components/ActivityFilters/ActivityFilters';
export type {
  ActivityFiltersProps,
  ActivityFiltersPopoverProps,
} from './components/ActivityFilters/ActivityFilters';
export type {
  ActivityFiltersData,
  Bank,
  BankYear,
  KnowledgeArea,
  KnowledgeItem,
  KnowledgeStructureState,
} from './types/activityFilters';

export type { TablePaginationProps } from './components/Table/Table';

// TableProvider Component
export { TableProvider, isColumnSortable } from './components/TableProvider';
export type {
  ColumnConfig,
  SortableColumns,
  TableParams,
  PaginationConfig,
  TableProviderProps,
  EmptyStateConfig,
} from './components/TableProvider';

// Select Components
export {
  default as Select,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectItem,
} from './components/Select/Select';

// SearchSelect Component (Select with search functionality)
export { default as SearchSelect } from './components/SearchSelect/SearchSelect';
export type {
  SearchSelectProps,
  SearchSelectOption,
  SearchSelectPagination,
} from './components/SearchSelect/SearchSelect';

// MultiSearchSelect Component (SearchSelect for picking several values)
export { default as MultiSearchSelect } from './components/MultiSearchSelect/MultiSearchSelect';
export type {
  MultiSearchSelectProps,
  MultiSearchSelectOption,
  MultiSearchSelectPagination,
  MultiSearchSelectSize,
  MultiSearchSelectVariant,
} from './components/MultiSearchSelect/MultiSearchSelect';

// TypeSelector Component (Activity/Exam type switcher)
export {
  TypeSelector,
  default as TypeSelectorDefault,
} from './components/TypeSelector';
export type { TypeSelectorProps } from './components/TypeSelector';
export {
  type ActivityCategory,
  type ActiveTab,
  type TypeLabels,
  type TypeRoutes,
  type TypeConfig,
  ATIVIDADE_LABELS,
  PROVA_LABELS,
  DEFAULT_STATUS_OPTIONS,
  getTabPath,
  getTabFromPath,
  createActivityCategoryConfig,
} from './components/TypeSelector';

// Menu Components
export {
  default as Menu,
  MenuItem,
  MenuOverflow,
  MenuContent,
} from './components/Menu/Menu';

// PeriodSelector Component
export {
  PeriodSelector,
  Period,
  PERIOD_OPTIONS,
} from './components/PeriodSelector';
export type {
  PeriodTab,
  PeriodValue,
  PeriodSelectorProps,
} from './components/PeriodSelector';

// Card Components
export {
  CardActivitiesResults,
  CardPerformance,
  CardProgress,
  CardQuestions,
  CardResults,
  CardSimulado,
  CardStatus,
  CardTopic,
  CardTest,
  CardSimulationHistory,
  CardAudio,
  CardEssayHistory,
  CardReadingFluency,
  EssayStatus,
  EssayReviewStatus,
} from './components/Card/Card';
export type {
  EssayHistoryItem,
  EssayHistoryData,
  CardReadingFluencyProps,
  CardReadingFluencyState,
} from './components/Card/Card';
export { StatisticsCard } from './components/StatisticsCard/StatisticsCard';
export {
  StudentRanking,
  RankingCard,
} from './components/StudentRanking/StudentRanking';
export type {
  StudentRankingProps,
  StudentRankingItem,
  StudentRankingVariant,
  RankingCardProps,
} from './components/StudentRanking/StudentRanking';
export { QuestionsData } from './components/QuestionsData/QuestionsData';
export type {
  QuestionsDataProps,
  QuestionsDataItem,
} from './components/QuestionsData/QuestionsData';

// Skeleton Components
export {
  Skeleton,
  SkeletonText,
  SkeletonCircle,
  SkeletonRectangle,
  SkeletonRounded,
  SkeletonCard,
  SkeletonList,
  SkeletonTable,
} from './components/Skeleton/Skeleton';

// Media Components
export { default as NotFound } from './components/NotFound/NotFound';
export { default as RestrictedAccess } from './components/RestrictedAccess/RestrictedAccess';
export type { RestrictedAccessProps } from './components/RestrictedAccess/RestrictedAccess';
export { default as TokenValidation } from './components/TokenValidation/TokenValidation';
export type { TokenValidationProps } from './components/TokenValidation/TokenValidation';
export { default as NoSearchResult } from './components/NoSearchResult/NoSearchResult';
export type { NoSearchResultProps } from './components/NoSearchResult/NoSearchResult';
export { default as EmptyState } from './components/EmptyState/EmptyState';
export type { EmptyStateProps } from './components/EmptyState/EmptyState';
export { default as VideoPlayer } from './components/VideoPlayer/VideoPlayer';
export {
  PapoleVideoPlayer,
  formatPapoleTime,
  PAPOLE_CONTROLS_HIDE_DELAY_MS,
} from './components/PapoleVideoPlayer/PapoleVideoPlayer';
export type { PapoleVideoPlayerProps } from './components/PapoleVideoPlayer/PapoleVideoPlayer';
export { default as Whiteboard } from './components/Whiteboard/Whiteboard';
export { default as DownloadButton } from './components/DownloadButton/DownloadButton';

// RichEditor - WYSIWYG editor with LaTeX support (requires @tiptap/* dependencies)
export { RichEditor } from './components/RichEditor/RichEditor';
export { default as ArticleContent } from './components/ArticleContent/ArticleContent';
export type { ArticleContentProps } from './components/ArticleContent/ArticleContent';
export { toVideoEmbedUrl, isAllowedVideoEmbedSrc } from './utils/videoEmbed';
export { FormulaDialog } from './components/RichEditor/components/FormulaDialog';
export { MathNode } from './components/RichEditor/components/MathNode';
export {
  processLatexInHtml,
  unprocessLatexInHtml,
} from './components/RichEditor/components/utils';
export type {
  DownloadContent,
  DownloadButtonProps,
} from './components/DownloadButton/DownloadButton';

// Auth Components
export type { AuthContextType } from './components/Auth/Auth';
export {
  AuthProvider,
  ProtectedRoute,
  PublicRoute,
  withAuth,
  useAuth,
  useAuthGuard,
  useRouteAuth,
  getRootDomain,
} from './components/Auth/Auth';
export { useTokenInUrl } from './components/Auth/useTokenInUrl';
export {
  CardAccordation,
  AccordionGroup,
} from './components/Accordation/index';
export {
  AlternativesList,
  HeaderAlternative,
} from './components/Alternative/Alternative';
export { createZustandAuthAdapter } from './components/Auth/zustandAuthAdapter';
export { useUrlAuthentication } from './components/Auth/useUrlAuthentication';
export { useApiConfig } from './components/Auth/useApiConfig';

// Quiz Components
export { QuizVariant } from './components/Quiz/Quiz.types';
export {
  QuizTitle,
  Quiz,
  QuizHeader,
  QuizContent,
  QuizQuestionList,
  QuizFooter,
} from './components/Quiz/Quiz';
export type { QuizCompletionOverride } from './components/Quiz/Quiz';
export {
  getStatusBadge,
  QuizImageQuestion,
  QuizAlternative,
  QuizMultipleChoice,
  QuizDissertative,
  QuizTrueOrFalse,
  QuizConnectDots,
} from './components/Quiz/QuizContent';
export {
  QuizHeaderResult,
  QuizListResult,
  QuizResultHeaderTitle,
  QuizResultTitle,
  QuizResultPerformance,
  QuizListResultByMateria,
} from './components/Quiz/QuizResult';
export { TeacherFeedbackSection } from './components/Quiz/TeacherFeedbackSection';
export type { TeacherFeedbackSectionProps } from './components/Quiz/TeacherFeedbackSection';
export { TeacherQuestionComment } from './components/Quiz/TeacherQuestionComment';
export type { TeacherQuestionCommentProps } from './components/Quiz/TeacherQuestionComment';
export { QuestionCommentField } from './components/shared/QuestionCommentField';
export { ImageAnswerView } from './components/shared/ImageAnswerView';
export type {
  ImageAnswerViewProps,
  ImagePoint,
} from './components/shared/ImageAnswerView';
export { TrueFalseStatementList } from './components/shared/TrueFalseStatementList';
export type {
  TrueFalseStatementListProps,
  TrueFalseStatement,
} from './components/shared/TrueFalseStatementList';
export type { QuestionCommentFieldProps } from './components/shared/QuestionCommentField';
export { useQuizStore } from './components/Quiz/useQuizStore';
export { formatExamInfo } from './components/Quiz/Quiz.utils';
export { default as QuizTimer } from './components/QuizTimer/QuizTimer';
export type { QuizTimerProps } from './components/QuizTimer/QuizTimer';

// Quiz Types and Enums
export {
  QUESTION_DIFFICULTY,
  QUESTION_TYPE,
  QUESTION_STATUS,
  ANSWER_STATUS,
  SUBTYPE_ENUM,
  QUIZ_TYPE,
} from './components/Quiz/useQuizStore';
export { TrueFalseEnum } from './enums/Quiz';
export { SubjectEnum } from './enums/SubjectEnum';
export type {
  QuestionResult,
  Question,
  UserAnswerItem,
  QuizState,
  QuizInterface,
  DraftAnswerItem,
  SaveDraftPayload,
  DraftApiClient,
} from './components/Quiz/useQuizStore';

// Multiple Choice and Icon Components
export { MultipleChoiceList } from './components/MultipleChoice/MultipleChoice';
export { FillInBlanks } from './components/FillInBlanks/FillInBlanks';
export type {
  FillInBlanksProps,
  FillInBlanksOption,
} from './components/FillInBlanks/FillInBlanks';
export { ConnectDots } from './components/ConnectDots/ConnectDots';
export type {
  ConnectDotsProps,
  ConnectDotsOption,
} from './components/ConnectDots/ConnectDots';
export { default as IconRender } from './components/IconRender/IconRender';

// Hooks
export { useMobile, getDeviceType } from './hooks/useMobile';
export type { DeviceType } from './hooks/useMobile';
export { useTheme } from './hooks/useTheme';
export type { ThemeMode } from './hooks/useTheme';
export { useBrandingLogo } from './hooks/useBrandingLogo';
export type {
  BrandingLogoVariant,
  UseBrandingLogoOptions,
} from './hooks/useBrandingLogo';
export { useReadingFluencyAsset } from './hooks/useReadingFluencyAsset';
export type {
  UseReadingFluencyAssetOptions,
  ReadingFluencyAsset,
} from './hooks/useReadingFluencyAsset';
export { BrandingLogo } from './components/BrandingLogo/BrandingLogo';
export type { BrandingLogoProps } from './components/BrandingLogo/BrandingLogo';
export { UserIcon } from './components/UserIcon/UserIcon';
export type { UserIconProps } from './components/UserIcon/UserIcon';
export { AudioMixerReadingFluency } from './components/AudioMixerReadingFluency/AudioMixerReadingFluency';
export type {
  AudioMixerReadingFluencyProps,
  AudioMixerReadingFluencyHandle,
  AudioMixerStatus,
} from './components/AudioMixerReadingFluency/AudioMixerReadingFluency';
export { AudioRecorderReadingFluency } from './components/AudioRecorderReadingFluency/AudioRecorderReadingFluency';
export type {
  AudioRecorderReadingFluencyProps,
  AudioRecorderReadingFluencyHandle,
} from './components/AudioRecorderReadingFluency/AudioRecorderReadingFluency';
export { IconButtonReadingFluency } from './components/IconButtonReadingFluency/IconButtonReadingFluency';
export type { IconButtonReadingFluencyProps } from './components/IconButtonReadingFluency/IconButtonReadingFluency';
export { CloseButtonReadingFluency } from './components/CloseButtonReadingFluency/CloseButtonReadingFluency';
export type { CloseButtonReadingFluencyProps } from './components/CloseButtonReadingFluency/CloseButtonReadingFluency';
export { ReadAloudPromptReadingFluency } from './components/ReadAloudPromptReadingFluency/ReadAloudPromptReadingFluency';
export type { ReadAloudPromptReadingFluencyProps } from './components/ReadAloudPromptReadingFluency/ReadAloudPromptReadingFluency';
export {
  MicIconReadingFluency,
  MicOffIconReadingFluency,
  StopIconReadingFluency,
  PlayIconReadingFluency,
  PauseIconReadingFluency,
  VoiceIconReadingFluency,
  CloseIconReadingFluency,
  BookIconReadingFluency,
  MathIconReadingFluency,
  MathCoverIconReadingFluency,
  NextIconReadingFluency,
  TicoVoiceIconReadingFluency,
  VideosIconReadingFluency,
  LettersIconReadingFluency,
  NumbersIconReadingFluency,
  LibraryIconReadingFluency,
  ContentsIconReadingFluency,
} from './components/ReadingFluencyIcons';
export type {
  ReadingFluencyIconProps,
  LibraryIconReadingFluencyProps,
} from './components/ReadingFluencyIcons';
export { ModeToggleReadingFluency } from './components/ModeToggleReadingFluency/ModeToggleReadingFluency';
export type {
  ModeToggleReadingFluencyProps,
  ModeToggleReadingFluencyOption,
} from './components/ModeToggleReadingFluency/ModeToggleReadingFluency';
export { SelectionButtonReadingFluency } from './components/SelectionButtonReadingFluency/SelectionButtonReadingFluency';
export type { SelectionButtonReadingFluencyProps } from './components/SelectionButtonReadingFluency/SelectionButtonReadingFluency';
export { MathQuestionCardReadingFluency } from './components/MathQuestionCardReadingFluency/MathQuestionCardReadingFluency';
export type {
  MathQuestionCardReadingFluencyProps,
  MathQuestionCardReadingFluencyAlternative,
} from './components/MathQuestionCardReadingFluency/MathQuestionCardReadingFluency';
export { useDraftAutoSave } from './hooks/useDraftAutoSave';
export type {
  ApiClient as DraftApiClientAdapter,
  UseDraftAutoSaveOptions,
} from './hooks/useDraftAutoSave';
export { useCep } from './hooks/useCep';
export type { CepData } from './hooks/useCep';

// BreadcrumbMenu Components
export { BreadcrumbMenu } from './components/BreadcrumbMenu/BreadcrumbMenu';
export type { BreadcrumbMenuProps } from './components/BreadcrumbMenu/BreadcrumbMenu';
export { useBreadcrumbBuilder } from './components/BreadcrumbMenu/useBreadcrumbBuilder';
export type {
  BreadcrumbBuilderConfig,
  BreadcrumbLevel,
  BreadcrumbLevelWithData,
  BreadcrumbLevelStatic,
} from './components/BreadcrumbMenu/useBreadcrumbBuilder';
export { useUrlParams } from './components/BreadcrumbMenu/useUrlParams';
export type { UrlParamsConfig } from './components/BreadcrumbMenu/useUrlParams';
export { useBreadcrumb } from './components/BreadcrumbMenu/breadcrumbStore';
export type { BreadcrumbItem } from './components/BreadcrumbMenu/breadcrumbStore';
// Auth Hooks
export { useAppInitialization } from './hooks/useAppInitialization';
export { useAppContent } from './hooks/useAppContent';
export { useInstitutionId, useInstitution } from './hooks/useInstitution';
export type { InstitutionData } from './hooks/useInstitution';
export { useAuthStore } from './store/authStore';
export { useAppStore } from './store/appStore';
export { useQuestionFiltersStore } from './store/questionFiltersStore';
export type { QuestionFiltersState } from './store/questionFiltersStore';
export { useLessonFiltersStore } from './store/lessonFiltersStore';
export type { LessonFiltersState } from './store/lessonFiltersStore';

export {
  useMediaPreferencesStore,
  useMediaVolumePreference,
  DEFAULT_MEDIA_VOLUME,
  UNMUTE_FALLBACK_VOLUME,
} from './store/mediaPreferencesStore';
export type { MediaPreferencesState } from './store/mediaPreferencesStore';

export {
  useLayoutPreferencesStore,
  usePanelWidthPreference,
  clampPanelWidth,
  SIDE_PANEL_DEFAULT_WIDTH,
} from './store/layoutPreferencesStore';
export type {
  LayoutPreferencesState,
  LayoutScope,
  LayoutPanel,
  PanelWidths,
} from './store/layoutPreferencesStore';

export { useModulesStore } from './store/modulesStore';
export type { ModulesState } from './store/modulesStore';
export {
  DEFAULT_MODULES,
  DEFAULT_AI_ASSISTANT,
  DEFAULT_SIMULATIONS,
  DEFAULT_EXAMS,
  DEFAULT_PERFORMANCE_GRAPHS,
  DEFAULT_REPORTS,
  DEFAULT_SIMULATED_SCORE,
  mergeModulesConfig,
} from './types/modulesConfig';
export type {
  ModulesConfig,
  AiAssistantConfig,
  SimulationsConfig,
  PerformanceGraphsConfig,
  ReportsConfig,
  SimulatedScoreConfig,
  FeatureVisibility,
  FeatureVisibility as SimulationVisibility,
} from './types/modulesConfig';
export { useModules } from './hooks/useModules';
export type { UseModulesReturn } from './hooks/useModules';
export { ModuleProtectedRoute } from './components/ModuleProtectedRoute';
export type { ModuleProtectedRouteProps } from './components/ModuleProtectedRoute';
export type {
  AuthState,
  SessionInfo,
  AuthTokens,
  User,
  UserProfile,
} from './store/authStore';
export { ActivityCardQuestionBanks } from './components/ActivityCardQuestionBanks/ActivityCardQuestionBanks';
export { ActivityCardQuestionPreview } from './components/ActivityCardQuestionPreview/ActivityCardQuestionPreview';
export { ActivityListQuestions } from './components/ActivityListQuestions/ActivityListQuestions';
export type { ActivityListQuestionsProps } from './components/ActivityListQuestions/ActivityListQuestions';
export type {
  ActivityCardQuestionPreviewProps,
  MatchingPairPreview,
} from './components/ActivityCardQuestionPreview/ActivityCardQuestionPreview';
export { ActivityPreview } from './components/ActivityPreview/ActivityPreview';
export type {
  ActivityPreviewProps,
  PreviewQuestion,
} from './components/ActivityPreview/ActivityPreview';

export { LessonCardPreview } from './components/LessonCardPreview/LessonCardPreview';
export type {
  LessonCardPreviewProps,
  LessonCardPreviewSubject,
} from './components/LessonCardPreview/LessonCardPreview';
export { LessonPreview } from './components/LessonPreview/LessonPreview';
export type {
  LessonPreviewProps,
  PreviewLesson,
} from './components/LessonPreview/LessonPreview';

export {
  QuestionsPdfGenerator,
  QuestionsPdfContent,
  useQuestionsPdfPrint,
} from './components/QuestionsPdfGenerator';
export type { QuestionsPdfGeneratorProps } from './components/QuestionsPdfGenerator';
// Utils
export {
  cn,
  getSubjectColorWithOpacity,
  syncDropdownState,
  getSelectedIdsFromCategories,
  toggleArrayItem,
  toggleSingleValue,
  formatScore,
  formatPercentageRounded,
} from './utils/utils';
export { convertActivityFiltersToQuestionsFilter } from './utils/questionFiltersConverter';
export {
  MASK_TYPE,
  applyInputMask,
  formatCep,
  formatCnpj,
  formatCpf,
  formatDocument,
  formatPhone,
  isValidCnpj,
  maskCepInput,
  maskCnpjInput,
  maskCpfInput,
  maskPhoneInput,
} from './utils/brazilianFormatters';
export { BR_STATES_FULL, UF_LIST } from './utils/brazilianStates';
export type { UF } from './utils/brazilianStates';
export { profileImageLabel } from './utils/profileImageA11y';
export type { ProfileImageLabelOptions } from './utils/profileImageA11y';
export { default as MaskedInput } from './components/MaskedInput/MaskedInput';
export type { MaskedInputProps } from './components/MaskedInput/MaskedInput';
export { default as HierarchicalCheckboxGroup } from './components/HierarchicalCheckboxGroup/HierarchicalCheckboxGroup';
export type {
  HierarchicalCheckboxGroupItem,
  HierarchicalCheckboxGroupProps,
  HierarchicalCheckboxItem,
  HierarchicalCheckboxItemsLayout,
} from './components/HierarchicalCheckboxGroup/HierarchicalCheckboxGroup';
export {
  mapQuestionTypeToEnum,
  mapQuestionTypeToEnumRequired,
} from './utils/questionTypeUtils';
// Activity Details Types
export {
  STUDENT_ACTIVITY_STATUS,
  ACTIVITY_AVAILABILITY,
  studentActivityStatusSchema,
} from './types/activityDetails';

// Lesson Availability Types
export { LESSON_AVAILABILITY } from './types/lessonAvailability';
export type {
  LessonAvailability,
  LessonAvailabilityResult,
} from './types/lessonAvailability';

// Lesson Availability Utils
export {
  checkLessonAvailability,
  isLessonNotYetAvailable,
  isLessonExpired,
} from './utils/lessonAvailabilityUtils';

// Calendar Activity Utils (timezone-safe date helpers shared by aluno/professor)
export {
  getActivityDateKey,
  getCalendarActivityStatus,
  filterActivitiesFromDate,
} from './utils/calendarActivityUtils';
export type { DatedActivity } from './utils/calendarActivityUtils';

// Activity Details Utils
export {
  getStatusBadgeConfig,
  formatTimeSpent,
  formatQuestionNumbers,
  formatDateToBrazilian,
  formatActivityDateToBrazilian,
} from './utils/utils';
export type {
  StudentActivityStatus,
  ActivityAvailability,
  ActivityStudentData,
  Pagination as ActivityDetailsPagination,
  GeneralStats,
  QuestionStats,
  ActivityMetadata,
  ActivityDetailsData,
  ActivityDetailsQueryParams,
  ActivityStudentTableItem,
  StatusBadgeConfig,
} from './types/activityDetails';

// Activity Details Component
export { ActivityDetails } from './components/ActivityDetails/ActivityDetails';
export type { ActivityDetailsProps } from './components/ActivityDetails/ActivityDetails';
export { useActivityDetails } from './hooks/useActivityDetails';
export type { UseActivityDetailsReturn } from './hooks/useActivityDetails';

// Support Components
export {
  Support,
  TicketModal,
  SidebarMenuItem,
  TicketListItem,
  TicketList,
  getCategoryIcon,
  formatTicketTime,
  useInfiniteScrollSentinel,
  supportSchema,
} from './components/Support';
export type {
  SupportProps,
  TicketModalProps,
  SidebarMenuItemProps,
  SidebarMenuItemVariant,
  SidebarMenuItemSize,
  SidebarMenuItemActiveTone,
  SidebarMenuItemCountTone,
  TicketListItemProps,
  TicketListItemTone,
  TicketListItemBadgeTone,
  TicketListItemSize,
  TicketListProps,
  TicketListItemData,
  UseInfiniteScrollSentinelOptions,
  SupportFormData,
} from './components/Support';

// Support Timeline (SAC)
export { default as SupportTimelineItem } from './components/SupportTimeline/SupportTimelineItem';
export type { SupportTimelineItemProps } from './components/SupportTimeline/SupportTimelineItem';
export { SUPPORT_TIMELINE_STATUS } from './types/supportTimeline';
export type { SupportTimelineStatus } from './types/supportTimeline';

// Support User Panel (SAC)
export { default as SupportUserPanel } from './components/SupportUserPanel/SupportUserPanel';
export type { SupportUserPanelProps } from './components/SupportUserPanel/SupportUserPanel';
export type { SupportProfileTabProps } from './components/SupportUserPanel/SupportProfileTab';
export type { SupportHistoryTabProps } from './components/SupportUserPanel/SupportHistoryTab';
export type { SupportTicketDetailsTabProps } from './components/SupportUserPanel/SupportTicketDetailsTab';
export {
  SUPPORT_USER_PANEL_TAB,
  SUPPORT_CHANNEL,
  SUPPORT_TICKET_PRIORITY,
  SUPPORT_TICKET_CARD_STATUS,
  SUPPORT_HISTORY_FILTER,
} from './types/supportUserPanel';
export type {
  SupportUserPanelTab,
  SupportChannel,
  SupportTicketPriority,
  SupportTicketCardStatus,
  SupportHistoryFilter,
  SupportContact,
  SupportContactNote,
  SupportTicketResolver,
  SupportTicketSummary,
  SupportTicketId,
  SupportHistorySummary,
  SupportTicketTimelineEvent,
  SupportReasonOption,
  SupportTicketDetails,
} from './types/supportUserPanel';

// Support Chat (SAC)
export { default as SupportChatMessage } from './components/SupportChat/SupportChatMessage';
export type { SupportChatMessageProps } from './components/SupportChat/SupportChatMessage';
export { default as SupportChatEvent } from './components/SupportChat/SupportChatEvent';
export type { SupportChatEventProps } from './components/SupportChat/SupportChatEvent';
export { default as SupportChatTypingIndicator } from './components/SupportChat/SupportChatTypingIndicator';
export type { SupportChatTypingIndicatorProps } from './components/SupportChat/SupportChatTypingIndicator';
export { default as SupportChatComposer } from './components/SupportChat/SupportChatComposer';
export {
  default as SupportChatEmojiPicker,
  SUPPORT_CHAT_EMOJI_CATEGORIES,
} from './components/SupportChat/SupportChatEmojiPicker';
export type {
  SupportChatEmojiPickerProps,
  SupportChatEmojiCategory,
} from './components/SupportChat/SupportChatEmojiPicker';
export type {
  SupportChatComposerProps,
  SupportComposerSubmitStatus,
  SupportComposerStatusOption,
} from './components/SupportChat/SupportChatComposer';
export {
  SUPPORT_CHAT_MESSAGE_TYPE,
  SUPPORT_CHAT_SEND_STATUS,
  SUPPORT_CHAT_EVENT_TYPE,
  SUPPORT_CHAT_REPLY_MODE,
} from './types/supportChat';
export type {
  SupportChatMessageType,
  SupportChatSendStatus,
  SupportChatEventType,
  SupportChatReplyMode,
  SupportChatAttachment,
  SupportChatAuthor,
  SupportChatFaqReference,
} from './types/supportChat';
export { getInitials } from './utils/getInitials';

// Support Conversation (SAC backoffice — central area of the ticket screen)
export { default as SupportTicketConversation } from './components/SupportConversation/SupportTicketConversation';
export type { SupportTicketConversationProps } from './components/SupportConversation/SupportTicketConversation';
export { default as SupportConversationHeader } from './components/SupportConversation/SupportConversationHeader';
export type { SupportConversationHeaderProps } from './components/SupportConversation/SupportConversationHeader';
export { default as SupportConversationMessages } from './components/SupportConversation/SupportConversationMessages';
export type { SupportConversationMessagesProps } from './components/SupportConversation/SupportConversationMessages';
export { default as SupportStatusBanner } from './components/SupportConversation/SupportStatusBanner';
export type { SupportStatusBannerProps } from './components/SupportConversation/SupportStatusBanner';
export {
  SUPPORT_CONVERSATION_ITEM,
  SUPPORT_STATUS_BANNER_VARIANT,
} from './types/supportConversation';
export type {
  SupportConversationItem,
  SupportConversationItemKind,
  SupportConversationDateItem,
  SupportConversationEventItem,
  SupportConversationMessageItem,
  SupportStatusBannerVariant,
  SupportStatusBannerAction,
  SupportConversationStatusTone,
  SupportConversationOption,
  SupportConversationChannel,
  SupportQuickReply,
} from './types/supportConversation';

// Support Conclusion (SAC backoffice)
export { default as SupportConcludeModal } from './components/SupportConcludeModal/SupportConcludeModal';
export type { SupportConcludeModalProps } from './components/SupportConcludeModal/SupportConcludeModal';
export { SUPPORT_CONCLUSION_REASONS } from './components/SupportConcludeModal/supportConclusionReasons';
export {
  SUPPORT_PROBLEM_TYPE,
  SUPPORT_CONCLUDED_STATUS,
  SUPPORT_CONCLUSION_OUTCOME,
} from './types/supportConclusion';
export type {
  SupportProblemType,
  SupportConclusionOutcome,
  SupportConclusionSubReason,
  SupportConclusionReason,
  SupportConclusionFormData,
  ConcludeSupportTicketRequest,
} from './types/supportConclusion';

// Support Types
export {
  SupportStatus,
  SupportCategory,
  getStatusBadgeAction,
  getStatusText,
  getCategoryText,
  mapApiStatusToInternal,
  mapInternalStatusToApi,
  SupportType,
  SUPPORT_TICKET_ORIGIN,
  isSupportTicketOrigin,
} from './types/support';
export type {
  SupportTicketOrigin,
  TicketStatus,
  ProblemType,
  TabType,
  SupportResponse,
  SupportTicket,
  CreateSupportTicketRequest,
  CreateSupportTicketResponse,
  SupportTicketAPI,
  SupportPagination,
  GetSupportTicketsResponse,
  SupportAnswerAPI,
  GetSupportAnswersResponse,
  SubmitSupportAnswerRequest,
  SubmitSupportAnswerResponse,
  SupportApiClient,
  SupportFeatureFlags,
  SupportZendeskKeys,
} from './types/support';

// Zendesk Widget Component
export { ZendeskWidget } from './components/ZendeskWidget';
export type { ZendeskWidgetProps } from './components/ZendeskWidget';

// Support Chat Widget (native support)
export {
  SupportChatWidget,
  NativeSupportChat,
  createMockSupportChatAdapter,
  createGuestSupportChatAdapter,
  fromSupportAnswer,
  openSupportChat,
  OPEN_SUPPORT_CHAT_EVENT,
} from './components/SupportChatWidget';
export type {
  SupportChatWidgetProps,
  NativeSupportChatProps,
  SupportChatWindowState,
  MockSupportChatAdapterOptions,
  GuestSupportChatAdapterOptions,
} from './components/SupportChatWidget';
export { useSupportChat } from './hooks/useSupportChat';
export type {
  UseSupportChatConfig,
  UseSupportChatReturn,
} from './hooks/useSupportChat';
export {
  SUPPORT_CHAT_STATUS,
  SUPPORT_CHAT_HANDLER,
  SUPPORT_CHAT_AUTHOR,
  SUPPORT_CHAT_GUEST_SENDER_ID,
} from './types/supportChat';
export type {
  SupportChatStatus,
  SupportChatHandler,
  SupportChatAuthorRole,
  // Aliased: SupportChatMessage / SupportChatEvent are the SAC components
  SupportChatMessage as SupportChatMessageData,
  SupportChatTicket,
  SupportChatEvent as SupportChatRealtimeEvent,
  StartSupportChatInput,
  SupportChatAdapter,
  SupportChatFlags,
  SupportChatTheme,
  SupportChatUser,
  SupportChatHttpClient,
  SupportChatAnswerApi,
} from './types/supportChat';

// Support Feature Flag Hook
export { useSupportFeatureFlag } from './hooks/useSupportFeatureFlag';
export type {
  UseSupportFeatureFlagConfig,
  UseSupportFeatureFlagReturn,
} from './hooks/useSupportFeatureFlag';

// Profile Labels Hook
export { useProfileLabels } from './hooks/useProfileLabels';
export type {
  UseProfileLabelsConfig,
  UseProfileLabelsReturn,
} from './hooks/useProfileLabels';
export { DEFAULT_PROFILE_LABELS, getProfileLabel } from './types/profileLabels';
export type {
  ProfileLabelsMap,
  ProfileLabelsFeatureFlag,
} from './types/profileLabels';

// Zendesk messenger loader (resilient: retry until ready)
export { useZendesk } from './hooks/useZendesk';
export type { UseZendeskConfig, UseZendeskReturn } from './hooks/useZendesk';

// SendActivityModal Component
export { SendActivityModal } from './components/SendActivityModal';
export { useSendActivityModal } from './components/SendActivityModal';
export type {
  SendActivityModalProps,
  SendActivityFormData,
  ActivitySubtype,
  StepErrors,
  StepState,
  StepConfig,
  SendActivityModalInitialData,
} from './components/SendActivityModal';
export {
  validateActivityStep,
  validateRecipientStep,
  validateDeadlineStep,
  validateStep,
  isStepValid,
  isFormValid,
  ERROR_MESSAGES,
} from './components/SendActivityModal';

// ChooseActivityModelModal Component
export { ChooseActivityModelModal } from './components/ChooseActivityModelModal';
export type { ChooseActivityModelModalProps } from './components/ChooseActivityModelModal';

// SaveActivityModelModal Component
export { SaveActivityModelModal } from './components/SaveActivityModelModal';
export type { SaveActivityModelModalProps } from './components/SaveActivityModelModal';

// SendLessonModal Component
export { SendLessonModal } from './components/SendLessonModal';
export { useSendLessonModal } from './components/SendLessonModal';
export type {
  SendLessonModalProps,
  SendLessonFormData,
  StepErrors as SendLessonStepErrors,
  StepState as SendLessonStepState,
  StepConfig as SendLessonStepConfig,
} from './components/SendLessonModal';

// Lessons catalogue (subjects -> topics -> lesson page)
export {
  LessonsCatalogPage,
  LessonTopicsPage,
  LessonViewPage,
  LessonResultsSection,
  useLessonQueue,
  resolveVideoEndAction,
  NextLessonCountdown,
  NEXT_LESSON_COUNTDOWN_SECONDS,
  LessonQueueControls,
} from './components/LessonsCatalog';
export type {
  LessonsCatalogPageProps,
  LessonTopicsPageProps,
  LessonViewPageProps,
  LessonResultsSectionProps,
  LessonQueueItem,
  UseLessonQueueOptions,
  UseLessonQueueReturn,
  VideoEndAction,
  NextLessonCountdownProps,
} from './components/LessonsCatalog';
export {
  LessonVideoSection,
  LessonPodcastSection,
  LessonBoardImagesSection,
} from './components/shared/LessonMediaSections';
export type {
  LessonVideoData,
  LessonPodcastData,
  LessonVideoSectionProps,
  LessonPodcastSectionProps,
  LessonBoardImagesSectionProps,
} from './components/shared/LessonMediaSections';
export {
  useLessonCinemaLayout,
  useStagedPlayerMedia,
} from './components/shared/LessonMediaSections';
export type {
  StagedPlayerMedia,
  UseStagedPlayerMediaReturn,
} from './components/shared/LessonMediaSections';
export { createUseClassesCatalog } from './hooks/useClassesCatalog';
export {
  createUseClassTopics,
  transformTopicsResponse,
} from './hooks/useClassTopics';
export {
  createUseClassLessons,
  fetchLessonById,
} from './hooks/useClassLessons';
export {
  createUseLessonSearch,
  MIN_SEARCH_LENGTH,
  SEARCH_DEBOUNCE_MS,
} from './hooks/useLessonSearch';
export { createUseLessonProgressTracker } from './hooks/useLessonProgressTracker';
export { createUseLessonTelemetry } from './hooks/useLessonTelemetry';
export {
  createUseLessonPlayback,
  resumeSecondsFor,
  PLAYBACK_SYNC_INTERVAL_MS,
  PLAYBACK_RESTART_RATIO,
} from './hooks/useLessonPlayback';
export type {
  UseLessonPlaybackOptions,
  UseLessonPlaybackReturn,
} from './hooks/useLessonPlayback';
export { useLessonsStore } from './store/lessonsStore';
export {
  mapApiLessonToLessonDetails,
  DEFAULT_PODCAST_TITLE,
} from './utils/lessonsCatalog';
// `KnowledgeArea` and `LessonProgress` are already taken in this barrel by the
// activity-filters and recommended-lesson-details types, so the catalogue's
// versions are re-exported under prefixed names. The unprefixed names remain
// available from the `./types/lessonscatalog` subpath.
export type {
  LessonsMode,
  LessonsCatalogRoutes,
  LessonsCatalogNavigationState,
  KnowledgeArea as LessonsCatalogKnowledgeArea,
  SubjectWithProgress,
  SubjectProgress,
  Topic as LessonsCatalogTopic,
  TopicCategory,
  ClassTopicsData,
  LessonDetails,
  LessonProgress as CatalogLessonProgress,
  ApiLessonData,
  LessonSearchResultItem,
} from './types/lessonsCatalog';

// Recommended Lessons / RecommendedClass History Component
export {
  RecommendedLessonsHistory,
  RecommendedClassPageTab,
} from './components/RecommendedLessonsHistory';
export type { RecommendedLessonsHistoryProps } from './components/RecommendedLessonsHistory';

// Recommended Lesson Details Component
export {
  RecommendedLessonDetails,
  StudentPerformanceModal,
} from './components/RecommendedLessonDetails';
export type {
  RecommendedLessonDetailsProps,
  StudentPerformanceModalProps,
  StudentPerformanceData,
  StudentPerformanceLabels,
  LessonProgress,
  LessonQuestion,
  QuestionAlternative,
  LessonDetailsLabels,
  DisplayStudent,
} from './components/RecommendedLessonDetails';

// Recommended Lessons Hook Factory
export {
  createUseRecommendedLessonsHistory,
  createRecommendedLessonsHistoryHook,
  determineRecommendedClassStatus,
  transformRecommendedClassToTableItem,
  handleRecommendedClassFetchError,
  recommendedClassHistoryApiResponseSchema,
} from './hooks/useRecommendedLessons';
export type {
  UseRecommendedLessonsHistoryState,
  UseRecommendedLessonsHistoryReturn,
} from './hooks/useRecommendedLessons';

// Recommended Lessons Page Hook Factory
export {
  createUseRecommendedLessonsPage,
  createRecommendedLessonsPageHook,
} from './hooks/useRecommendedLessonsPage';
export type {
  UseRecommendedLessonsPageConfig,
  UseRecommendedLessonsPageReturn,
  RecommendedLessonsApiClient,
  RecommendedLessonsUserData,
  RecommendedLessonsPagePaths,
  RecommendedLessonsPageEndpoints,
  RecommendedLessonsPageTexts,
  UserInstitution as RecommendedLessonsUserInstitution,
  SubTeacherTopicClass as RecommendedLessonsSubTeacherTopicClass,
} from './hooks/useRecommendedLessonsPage';

// Recommended Lesson Details Hook Factory
export {
  createUseRecommendedLessonDetails,
  createRecommendedLessonDetailsHook,
  handleLessonDetailsFetchError,
  recommendedClassApiResponseSchema,
  recommendedClassDetailsApiResponseSchema,
  historyApiResponseSchema,
} from './hooks/useRecommendedLessonDetails';
export type {
  UseRecommendedLessonDetailsState,
  UseRecommendedLessonDetailsReturn,
  LessonDetailsApiClient,
} from './hooks/useRecommendedLessonDetails';

// Recommended Lessons Types
export {
  RecommendedClassApiStatus,
  RecommendedClassDisplayStatus,
  RecommendedClassBadgeActionType,
  getRecommendedClassStatusBadgeAction,
  RECOMMENDED_CLASS_FILTER_STATUS_OPTIONS,
  RECOMMENDED_CLASS_STATUS_OPTIONS,
  StudentLessonStatus,
  getStudentStatusBadgeAction,
  isDeadlinePassed,
  deriveStudentStatus,
  formatDaysToComplete,
  RecommendedClassDraftType,
  RECOMMENDED_CLASS_ACTIVITY_STATUS,
} from './types/recommendedLessons';
export type {
  RecommendedClassSubject,
  RecommendedClassCreator,
  RecommendedClassStats,
  RecommendedClassBreakdown,
  RecommendedClassData,
  RecommendedClassHistoryItem,
  RecommendedClassTableItem,
  RecommendedClassHistoryApiResponse,
  RecommendedClassHistoryFilters,
  RecommendedClassHistoryPagination,
  RecommendedClassFilterOption,
  RecommendedClassUserFilterData,
  // Lesson Details API Types
  RecommendedClassDetailStudent,
  RecommendedClassDetailAggregated,
  RecommendedClassDetailContentPerformanceItem,
  RecommendedClassDetailContentPerformance,
  RecommendedClassDetailsData,
  RecommendedClassDetailsApiResponse,
  RecommendedClassLessonSubject,
  RecommendedClassLesson,
  RecommendedClassLessonProgress,
  RecommendedClassLessonsItem,
  RecommendedClassMetadata,
  RecommendedClassApiResponse,
  LessonDetailsData,
  // RecommendedClass Models Types
  RecommendedClassModelResponse,
  RecommendedClassModelTableItem,
  RecommendedClassModelsApiResponse,
  RecommendedClassModelFilters,
  RecommendedClassModelPagination,
  // RecommendedClass Activity Types
  RecommendedClassActivityStatus,
  RecommendedClassActivity,
  RecommendedClassSupUsersActivities,
  RecommendedClassActivities,
} from './types/recommendedLessons';

// RecommendedClass Models Hook Factory
export {
  createUseRecommendedClassModels,
  createRecommendedClassModelsHook,
  transformRecommendedClassModelToTableItem,
  handleRecommendedClassModelFetchError,
  recommendedClassModelsApiResponseSchema,
  DEFAULT_RECOMMENDED_CLASS_MODELS_PAGINATION,
} from './hooks/useRecommendedClassModels';
export type {
  UseRecommendedClassModelsState,
  UseRecommendedClassModelsReturn,
} from './hooks/useRecommendedClassModels';

// RecommendedClass Drafts Hook Factory
export {
  createUseRecommendedClassDrafts,
  createRecommendedClassDraftsHook,
  handleRecommendedClassDraftFetchError,
  DEFAULT_RECOMMENDED_CLASS_DRAFTS_PAGINATION,
} from './hooks/useRecommendedClassDrafts';
export type {
  UseRecommendedClassDraftsState,
  UseRecommendedClassDraftsReturn,
} from './hooks/useRecommendedClassDrafts';

// RecommendedClass Drafts Tab Component
export { RecommendedClassDraftsTab } from './components/RecommendedLessonsHistory/tabs/DraftsTab';
export type { RecommendedClassDraftsTabProps } from './components/RecommendedLessonsHistory/tabs/DraftsTab';

// Activities History Component
export { ActivitiesHistory } from './components/ActivitiesHistory';
export type { ActivitiesHistoryProps } from './components/ActivitiesHistory';

// Activity Page Layout Component
export {
  ActivityPageLayout,
  ActivityTab,
} from './components/ActivityPageLayout';
export type { ActivityPageLayoutProps } from './components/ActivityPageLayout';

// Unified History Page Component
export { UnifiedHistoryPage } from './components/UnifiedHistoryPage';
export type {
  UnifiedHistoryPageProps,
  UserData as UnifiedHistoryPageUserData,
  ApiFilterOptions as UnifiedHistoryPageApiFilterOptions,
} from './components/UnifiedHistoryPage';

// Unified Draft Model Page Component
export { UnifiedDraftModelPage } from './components/UnifiedDraftModelPage';
export type {
  UnifiedDraftModelPageProps,
  UserData as UnifiedDraftModelPageUserData,
} from './components/UnifiedDraftModelPage';

// Activities History Hook Factory
export {
  createUseActivitiesHistory,
  createActivitiesHistoryHook,
  transformActivityToTableItem,
  extractActivityFilterOptions,
  DEFAULT_ACTIVITIES_PAGINATION,
  DEFAULT_ACTIVITY_FILTER_OPTIONS,
} from './hooks/useActivitiesHistory';
export type {
  UseActivitiesHistoryOptions,
  UseActivitiesHistoryState,
  UseActivitiesHistoryReturn,
  ActivityApiFilterOptions,
} from './hooks/useActivitiesHistory';

// Activity Drafts Hook Factory
export {
  createUseActivityDrafts,
  createActivityDraftsHook,
  transformDraftToTableItem as transformActivityDraftToTableItem,
  DEFAULT_DRAFTS_PAGINATION,
} from './hooks/useActivityDrafts';
export type {
  UseActivityDraftsOptions,
  UseActivityDraftsState,
  UseActivityDraftsReturn,
} from './hooks/useActivityDrafts';

// Activity Models Hook Factory
export {
  createUseActivityModels,
  createActivityModelsHook,
  transformModelToTableItem,
  DEFAULT_MODELS_PAGINATION,
} from './hooks/useActivityModels';

// Activity Draft Model Page Hook (shared logic for drafts/models pages)
export { useActivityDraftModelPage } from './hooks/useActivityDraftModelPage';
export type {
  UseActivityDraftModelPageOptions,
  UseActivityDraftModelPageReturn,
} from './hooks/useActivityDraftModelPage';
export type {
  UseActivityModelsOptions,
  UseActivityModelsState,
  UseActivityModelsReturn,
} from './hooks/useActivityModels';

// Students Highlight Hook Factory
export {
  createUseStudentsHighlight,
  createStudentsHighlightHook,
  calculatePerformancePercentage,
  transformStudentHighlightItem,
  handleStudentsHighlightFetchError,
  studentsHighlightApiResponseSchema,
  PERIOD_TABS,
} from './hooks/useStudentsHighlight';
export type {
  StudentsHighlightPeriod,
  StudentsHighlightType,
  TrendDirection,
  StudentsHighlightFilters,
  StudentHighlightApiItem,
  StudentsHighlightApiResponse,
  StudentHighlightItem,
  UseStudentsHighlightState,
  UseStudentsHighlightReturn,
} from './hooks/useStudentsHighlight';

// Questions Data Hook Factory
export {
  createUseQuestionsData,
  createQuestionsDataHook,
  transformQuestionsData,
  handleQuestionsDataFetchError,
  questionsDataApiResponseSchema,
} from './hooks/useQuestionsData';
export type {
  QuestionsDataPeriod,
  QuestionsDataTrendDirection,
  QuestionsDataFilters,
  QuestionsDataTrend,
  QuestionsDataApiData,
  QuestionsDataApiResponse,
  QuestionsDataHookResult,
  UseQuestionsDataState,
  UseQuestionsDataReturn,
} from './hooks/useQuestionsData';

// Activities History Types
export {
  ActivityApiStatus,
  ActivityDisplayStatus,
  ActivityBadgeActionType,
  ActivityDraftType,
  getActivityStatusBadgeAction,
  mapActivityStatusToDisplay,
  ACTIVITY_FILTER_STATUS_OPTIONS,
} from './types/activitiesHistory';
export type {
  ActivityHistoryResponse,
  ActivityTableItem,
  ActivityPagination,
  ActivitiesHistoryApiResponse,
  ActivityHistoryFilters,
  ActivityDraftFilters,
  ActivityModelResponse,
  ActivityModelTableItem,
  ActivityModelsApiResponse,
  ActivityModelFilters,
  ActivityFilterOption,
  ActivityUserFilterData,
} from './types/activitiesHistory';

// Subject Mappers
export {
  mapSubjectNameToEnum,
  mapSubjectEnumToName,
} from './utils/subjectMappers';

// Subject Cell Renderer
export { renderSubjectCell } from './utils/renderSubjectCell';
export { renderTextCell } from './utils/renderTextCell';

// Filter Helpers (robust version with deduplication)
export {
  getSchoolOptionsFromUserData,
  getSubjectOptionsFromUserData,
  getSchoolYearOptionsFromUserData,
  getClassOptionsFromUserData,
  buildUserFilterData,
  mergeFilterOptions,
} from './utils/filterHelpers';
export type {
  UserInstitutionData,
  SubTeacherTopicClassData,
  UserFilterSourceData,
} from './utils/filterHelpers';

// Draft Model Filter Helpers
export { createDraftsModelsFiltersConfig } from './utils/draftModelFilterHelpers';

// Pagination Types
export type { PaginationData } from './types/pagination';

// Chat Hooks
export { useChat, createUseChat, WS_STATES } from './hooks/useChat';
export type { UseChatOptions, UseChatReturn } from './hooks/useChat';
export { useChatRooms, createUseChatRooms } from './hooks/useChatRooms';
export type {
  UseChatRoomsOptions,
  UseChatRoomsReturn,
} from './hooks/useChatRooms';

// Chat Types
export { CHAT_MESSAGE_TYPES, PROFILE_ROLES } from './types/chat';
export type {
  ChatMessageType,
  ChatUser,
  AvailableUsers,
  ChatRoom,
  ChatRoomWithDetails,
  ChatMessage,
  ChatParticipant,
  WSUserInfo,
  WSClientMessageType,
  WSServerMessageType,
  WSClientMessage,
  WSServerMessage,
  ChatApiClient,
  AvailableUsersResponse,
  CreateRoomResponse,
  GetRoomsResponse,
  GetRoomDetailsResponse,
} from './types/chat';

// Chat Component
export { Chat, ChatLoading } from './components/Chat';
export type { ChatProps } from './components/Chat';

// Chat Utils
export {
  getChatWsUrl,
  getChatUserInfo,
  isChatUserInfoValid,
} from './utils/chatUtils';
export type { ChatUserInfo } from './utils/chatUtils';

// Chatbot Hook
export { createUseChatbot } from './hooks/useChatbot';
export type { UseChatbotReturn } from './hooks/useChatbot';

// Chatbot Types
export { CHATBOT_MESSAGE_ROLES } from './types/chatbot';
export type {
  ChatbotRole,
  ChatbotMessage as ChatbotMessageData,
  ChatbotConversation,
  ChatbotCurrentContext,
  SendChatbotMessagePayload,
  SendChatbotMessageResult,
  ChatbotUser,
  ChatbotApiClient,
} from './types/chatbot';

// Chatbot Components
export {
  Chatbot,
  ChatbotFab,
  ChatbotPanel,
  ChatbotMessageList,
  ChatbotMessage,
  ChatbotInput,
  ChatbotTypingIndicator,
  ChatbotConversationList,
  ChatbotContentRenderer,
} from './components/Chatbot';
export type {
  ChatbotProps,
  ChatbotFabProps,
  ChatbotPanelProps,
  ChatbotMessageListProps,
  ChatbotMessageProps,
  ChatbotInputProps,
  ChatbotTypingIndicatorProps,
  ChatbotConversationListProps,
  ChatbotContentRendererProps,
} from './components/Chatbot';

// Accessibility Widget
export {
  AccessibilityWidget,
  AccessibilityFab,
  AccessibilityPanel,
  LibrasFab,
  VLibrasLoader,
  ReadingAid,
  ColorBlindFilters,
  TTSController,
  WebSpeechProvider,
} from './components/AccessibilityWidget';
export type {
  AccessibilityWidgetProps,
  AccessibilityFabProps,
  AccessibilityFabPosition,
  AccessibilityFabVerticalAlign,
  AccessibilityPanelProps,
  LibrasFabProps,
  TTSProvider,
  TTSVoice,
  TTSSpeakOptions,
  TTSProviderEvents,
} from './components/AccessibilityWidget';

// Accessibility Store + Hook
export {
  useAccessibilityStore,
  DEFAULT_ACCESSIBILITY_PREFERENCES,
  ColorBlindMode,
  getColorBlindClass,
  getColorBlindFilterId,
} from './store/accessibilityStore';
export type {
  AccessibilityStore,
  AccessibilityState,
  AccessibilityActions,
  AccessibilityPreferences,
  ContrastMode,
  SaturationMode,
  FontSizeLevel,
  SpacingLevel,
  ReadingAid as ReadingAidMode,
  TTSMode,
  TTSStatus,
} from './store/accessibilityStore';
export { useA11yPreferences } from './hooks/useA11yPreferences';
export { useA11yKeyboardShortcut } from './hooks/useA11yKeyboardShortcut';
export { useTTS } from './hooks/useTTS';
export type { UseTTSReturn } from './hooks/useTTS';

// Forum Component
export { Forum } from './components/Forum/Forum';
export type { ForumProps } from './components/Forum/Forum';

// Forum Hook
export { createUseForum } from './hooks/useForum';
export type { UseForumReturn } from './hooks/useForum';

// Forum Types
export type {
  ForumPostBase,
  ForumTopic,
  ForumReply,
  ForumPagination,
  ForumTopicsResponse,
  ForumTopicDetailResponse,
  ForumApiClient,
} from './types/forum';

// General Activity Types (calendar, activity list)
export {
  ActivityStatus as GeneralActivityStatus,
  ActivityFilter,
  CalendarActivityStatus,
} from './types/activities';
export type {
  Activity,
  CalendarActivity,
  ActivityResponse,
  CalendarActivitiesResponse,
} from './types/activities';

// Send Activity Hook
export { useSendActivity } from './hooks/useSendActivity';
export type {
  UseSendActivityConfig,
  UseSendActivityReturn,
  SendActivityCategoriesData,
  CreateActivityPayload,
  StudentPayload,
  ActivityModelItem,
  RecipientItem as SendActivityRecipientItem,
} from './types/sendActivity';

// Performance Types and Utils
export {
  PERFORMANCE_TAG_CONFIG,
  getPerformanceTag,
  getPerformanceTagConfig,
} from './types/performance';
export { PerformanceTag } from './types/performance';
export type { PerformanceTagConfig, TimeInterval } from './types/performance';

// Student Performance Details Modal
export { StudentPerformanceDetailsModal } from './components/StudentPerformanceDetailsModal';
export type {
  StudentPerformanceDetailsModalProps,
  StudentPerformanceDetailsData,
  StudentPerformanceDetailsLabels,
  ActivityProgress,
} from './components/StudentPerformanceDetailsModal';

// Student Lesson Progress Modal
export { StudentLessonProgressModal } from './components/StudentLessonProgressModal';
export type {
  StudentLessonProgressModalProps,
  StudentLessonProgressData,
  StudentLessonProgressLabels,
  TopicProgressItem,
  SubtopicProgressItem,
  ContentProgressItem,
  LessonProgressStatus,
} from './components/StudentLessonProgressModal';
export { DEFAULT_LESSON_PROGRESS_LABELS } from './components/StudentLessonProgressModal';

// TimeChart Components
export {
  TimeChart,
  TIME_CHART_CATEGORY_KEY,
  STUDENT_CATEGORIES,
  DEFAULT_CATEGORIES,
  calculateHourTicks,
  bgClassToCssVar,
  TimeChartItemModal,
} from './components/TimeChart/TimeChart';
export type {
  TimeChartItemModalProps,
  TimeChartItemBreakdownRow,
  TimeChartProps,
  TimeChartData,
  TimeChartCategory,
  TimeChartDayData,
  TimeChartRequest,
  TimeChartStudentPeriodItem,
  TimeChartStudentItemBreakdown,
  TimeChartStudentData,
  TimeChartDefaultPeriodItem,
  TimeChartDefaultItemBreakdown,
  TimeChartDefaultData,
  TimeChartResponse,
} from './components/TimeChart/TimeChart';

// SimpleBarChart Components
export { SimpleBarChart } from './components/SimpleBarChart/SimpleBarChart';
export type {
  SimpleBarChartProps,
  SimpleBarChartDataItem,
} from './components/SimpleBarChart/SimpleBarChart';

// VerticalBarChart Components
export { VerticalBarChart } from './components/VerticalBarChart/VerticalBarChart';
export type {
  VerticalBarChartProps,
  VerticalBarChartDataItem,
} from './components/VerticalBarChart/VerticalBarChart';

// ProficiencyChart Components
export { ProficiencyChart } from './components/ProficiencyChart/ProficiencyChart';
export type {
  ProficiencyChartProps,
  ProficiencyCounters,
} from './components/ProficiencyChart/ProficiencyChart';

// TimeReport Components
export {
  TimeReport,
  TimeCard,
  formatHoursToTime,
  getTrendDirection,
  formatVariation,
} from './components/TimeReport/TimeReport';
export type {
  TimeReportProps,
  TimeCardProps,
  TimeReportTab,
  TimeCardData,
  TimeCardTrend,
  TimeReportPeriod,
  TimeReportRequest,
  TimeMetric,
  CountMetric,
  TimeReportData,
  TimeReportResponse,
} from './components/TimeReport/TimeReport';

// PerformanceReport Components
export {
  PerformanceReport,
  PerformanceCard,
} from './components/PerformanceReport/PerformanceReport';
export type {
  PerformanceReportProps,
  PerformanceCardProps,
  PerformanceReportTab,
  PerformanceCardData,
  PerformanceReportPeriod,
  PerformanceReportRequest,
  PerformanceStudentData,
  PerformanceDefaultData,
  PerformanceReportResponse,
} from './components/PerformanceReport/PerformanceReport';

// PerformanceQuestionsData Components
export {
  PerformanceQuestionsData,
  PerformanceQuestionsVariant,
} from './components/PerformanceQuestionsData/PerformanceQuestionsData';
export type {
  PerformanceQuestionsDataProps,
  QuestionsVariantData,
  ContentVariantData,
  PerformanceFilterOption,
  PerformanceFilterConfig,
  PerformanceQuestionsPeriod,
  PerformanceQuestionsRequest,
  PerformanceQuestionsStudentResponse,
  PerformanceQuestionsDefaultResponse,
} from './components/PerformanceQuestionsData/PerformanceQuestionsData';

// PerformanceRanking Components
export { PerformanceRanking } from './components/PerformanceRanking/PerformanceRanking';
export type {
  PerformanceRankingProps,
  PerformanceRankingItem,
  PerformanceRankingData,
  GroupedBy,
} from './components/PerformanceRanking/PerformanceRanking';

// PerformanceReportModal Components
export {
  PerformanceReportModal,
  PerformanceReportModalVariant,
} from './components/PerformanceReportModal/PerformanceReportModal';
export type {
  PerformanceReportModalProps,
  UserPerformanceRequest,
  UserPerformanceQuestionStats,
  UserPerformanceMaterialStats,
  UserPerformanceLesson,
  UserPerformanceStudentData,
  UserPerformanceProfessionalData,
} from './components/PerformanceReportModal/PerformanceReportModal';

// AccessReportModal Components
export {
  AccessReportModal,
  AccessReportModalVariant,
} from './components/AccessReportModal/AccessReportModal';
export type {
  AccessReportModalProps,
  AccessReportStudentData,
  AccessReportProfessionalData,
  AccessReportTimePercentage,
  AccessReportUser,
  AccessReportByPlatform,
  AccessCountByPeriodItem,
} from './components/AccessReportModal/AccessReportModal';

// PeriodSelectorModal Components
export {
  PeriodSelectorModal,
  DEFAULT_PERIOD_SELECTION,
  getPeriodSelectionLabel,
} from './components/PeriodSelectorModal/PeriodSelectorModal';
export type { PeriodSelection } from './components/PeriodSelectorModal/PeriodSelectorModal';

// DownloadModal Components
export { default as DownloadModal } from './components/DownloadModal/DownloadModal';
export { DOWNLOAD_FORMAT } from './enums/DownloadFormat';
export { FILTER_CATEGORY, FILTER_GROUP } from './enums/FilterEnums';
export type {
  DownloadModalProps,
  DownloadFormat,
} from './components/DownloadModal/DownloadModal';

// ReportDetailModal Component
export { ReportDetailModal } from './components/ReportDetailModal';
export type {
  ReportDetailModalProps,
  ReportDetailModalSize,
} from './components/ReportDetailModal';

// PrintableUsersTable Component
export { default as PrintableUsersTable } from './components/PrintableUsersTable/PrintableUsersTable';
export type { PrintableUsersTableProps } from './components/PrintableUsersTable/PrintableUsersTable';

// Cookie and Domain Utils
export { getCookie, setCookie, removeCookie } from './utils/cookieUtils';
export type { CookieOptions } from './utils/cookieUtils';
export {
  resolveRootHostname,
  extractSubdomainSlug,
  buildLoginUrlWithReturnTo,
  markExplicitLogout,
} from './utils/domainUtils';
export {
  createHandOffChallenge,
  takeHandOffVerifier,
} from './utils/handOffVerifier';

// Report Export Utils
export { downloadExcel } from './utils/exportExcel';
export { printAsPdf } from './utils/exportPdf';
export { fetchAllPages } from './utils/fetchAllPages';
export { useReportPrint } from './hooks/useReportPrint';

// Report Export Types
export type { ExcelCell, SheetConfig } from './utils/exportExcel';
export type { PageRequest } from './utils/fetchAllPages';
export type { ReportPrintOptions } from './hooks/useReportPrint';

// SimulatedPerformance Component
export {
  useSimulatedPerformance,
  SimulatedPerformanceView,
  SCORE_TYPE_OPTIONS,
  SimulatedViewTab,
} from './components/SimulatedPerformance';
export type {
  UseSimulatedPerformanceOptions,
  UseSimulatedPerformanceReturn,
  SimulatedPerformanceViewProps,
} from './components/SimulatedPerformance';

// Profile Aggregation Utils
export {
  getAggregationTypeByProfile,
  shouldUseAggregatedOverview,
} from './utils/profileAggregation';

// Aggregated Overview Hook
export { useAggregatedOverview } from './components/SimulatedStudentsOverview';
export type {
  OverviewAggregationType,
  ClassOverviewItem,
  MunicipalityOverviewItem,
  StudentsOnlyOverviewData,
  ClassesOverviewData,
  MunicipalitiesOverviewData,
  AggregatedOverviewData,
  AggregatedOverviewParams,
  UseAggregatedOverviewState,
  UseAggregatedOverviewReturn,
} from './components/SimulatedStudentsOverview';
// Simulations Component (teacher-facing list + nested detail modal)
export {
  SimulationsPage,
  SimulationsDetailModal,
} from './components/SimulationsPage';
export type {
  SimulationsPageProps,
  SimulationsDetailModalProps,
} from './components/SimulationsPage';
export { createUseSimulations } from './hooks/useSimulations';
export type { UseSimulationsReturn } from './hooks/useSimulations';
export type {
  SimulationsStudentItem,
  SimulationsStudentsPage,
  SimulationsStudentsResponse,
  SimulationsStudentsFilters,
  StudentSimulationItem,
  SimulationsListData,
  SimulationsListResponse,
  SimulationsListFilters,
  SimulationQuestionStatus,
  SimulationDetailOption,
  SimulationDetailQuestion,
  SimulationDetailData,
  SimulationDetailResponse,
  NoteData,
  NoteResponse,
  QuestionCommentData,
  QuestionCommentResponse,
} from './types/simulations';

// ComparatorChart Components
export {
  // Base chart components
  Legend as ComparatorLegend,
  PercentageScale,
  ChartArea,
  BarChartRow,
  // Content components
  KnowledgeAreasContent,
  CurricularComponentsContent,
  CompetenciesContent,
  NationalAverageCard,
  NationalAveragesContent,
  // UI components
  ComparatorEmptyState,
  ComparatorLoadingState,
  ComparatorSelectTypeStep,
  ComparatorSelectItemsStep,
  ComparatorTabContent,
  // Main view
  ComparatorView,
} from './components/ComparatorChart';
export type {
  LegendProps as ComparatorLegendProps,
  LegendItem as ComparatorLegendItem,
  ChartAreaProps,
  BarChartRowProps,
  BarChartValue,
  KnowledgeAreasContentProps,
  CurricularComponentsContentProps,
  CompetenciesContentProps,
  NationalAverageCardProps,
  NationalAveragesContentProps,
  ComparatorEmptyStateProps,
  ComparatorSelectTypeStepProps,
  ComparatorSelectItemsStepProps,
  ComparatorTabContentProps,
  ComparatorViewProps,
} from './components/ComparatorChart';

// Comparator Types
export {
  ComparatorTabValue,
  DEFAULT_COMPARATOR_LABELS,
  DEFAULT_COMPARATOR_TABS,
  COMPARATOR_CHART_COLORS,
} from './types/comparator';
export type {
  ComparisonType,
  ComparatorTabType,
  ComparisonItem,
  KnowledgeAreaData,
  CurricularComponentData,
  CompetencyData,
  NationalAverageData,
  ComparatorData,
  ComparatorApiClient,
  ComparatorStoreState,
  UseComparatorReturn,
  ComparatorLabels,
  ComparatorTab,
} from './types/comparator';

// Comparator Hook
export {
  createUseComparator,
  createComparatorHook,
} from './hooks/useComparator';
export type { UseComparatorConfig } from './hooks/useComparator';

// Comparator Store
export {
  createComparatorStore,
  useComparatorStore,
} from './store/comparatorStore';
export type { CreateComparatorStoreConfig } from './store/comparatorStore';

// User Store
export { createUserStore } from './store/userStore';
export type {
  CreateUserStoreConfig,
  UserStoreApiClient,
  UserStoreState,
} from './store/userStore';

// User Types
export type {
  User as UserData,
  UserInfos,
  Profile,
  Institution,
  School as UserSchool,
  SchoolYear as UserSchoolYear,
  Class as UserClass,
  UserInstitution,
  Subject as UserSubject,
  SubTeacherTopicClass,
  MyDataResponse,
  UpdateMyDataRequest,
  UserTelemetryData,
  StudentDetailsResponse,
} from './types/user';

// Exam Types
export {
  ExamStatus,
  ExamDisplayStatus,
  mapExamStatusToDisplay,
} from './types/examsHistory';
export type {
  ExamFilterOption,
  ExamApiFilterOptions,
  ExamSubject,
  ExamBreakdownItem,
  ExamHistoryResponse,
  ExamTableItem,
  ExamsHistoryApiResponse,
  ExamHistoryFilters,
  ExamPagination,
} from './types/examsHistory';

export { ExamDraftType, ExamActivityCategory } from './types/examDrafts';
export {
  ContentVariant,
  CONTENT_VARIANTS,
  toContentVariant,
} from './types/contentVariant';
export type {
  AnswerSheetStudentData,
  ExamAnswerSheetsResponse,
} from './types/answerSheet';
export { escapeHtml } from './utils/escapeHtml';
export { buildEssaySheetPage } from './utils/essaySheetHtml';
export {
  buildAnswerSheetPage,
  buildAnswerSheetHtml,
  buildPrintableDocument,
} from './utils/answerSheetHtml';
export { buildExamPackagePages } from './utils/examPackagePages';
export type {
  ExamDraftFilters,
  ExamModelResponse,
  ExamModelTableItem,
  ExamModelsApiResponse,
  ExamModelFilters,
  ExamModelsPagination,
} from './types/examDrafts';

// Exam Hooks Factories
export {
  createUseExamsHistory,
  createExamsHistoryHook,
  transformExamToTableItem,
  handleExamFetchError,
  extractExamFilterOptions,
  DEFAULT_EXAMS_PAGINATION,
  DEFAULT_EXAM_FILTER_OPTIONS,
} from './hooks/useExamsHistory';
export type {
  UseExamsHistoryState,
  UseExamsHistoryReturn,
} from './hooks/useExamsHistory';

// NOTE: useExamDrafts and useExamModels removed - use createUseActivityDrafts/createUseActivityModels with { activityCategory: 'PROVA' }

// Exam Page Layout Component
export { ExamPageLayout, ExamTab } from './components/ExamPageLayout';
export type { ExamPageLayoutProps } from './components/ExamPageLayout';

// Exam Table Configs
export {
  examsTableColumns,
  getExamStatusBadgeAction,
  createExamDraftsModelsTableColumns,
} from './components/ExamPageLayout';
export type { ExamTableCallbacks } from './components/ExamPageLayout';

// Answer Sheet Preview Components
export {
  AnswerSheetPreview,
  AnswerSheetsBatchPreview,
  AnswerSheetCard,
  CardContainer as AnswerSheetCardContainer,
  PageContainer as AnswerSheetPageContainer,
  PrintStyles as AnswerSheetPrintStyles,
} from './components/ExamPageLayout';
export type {
  AnswerSheetPreviewProps,
  AnswerSheetsBatchPreviewProps,
  AnswerSheetData,
  AnswerSheetCardProps,
} from './components/ExamPageLayout';

// Exam Filter Helpers
export {
  EXAM_STATUS_OPTIONS,
  EXAM_FILTER_CATEGORY,
  EXAM_FILTER_GROUP,
  createExamDraftsModelsFiltersConfig,
  createExamHistoryFiltersConfig,
} from './utils/examFilterHelpers';

// Exam Details Types
export {
  StudentAnswerStatus,
  StudentAnswerDisplayStatus,
} from './types/examDetails';
export type {
  ExamStudentResult,
  ExamStudentTableItem,
  ExamStats,
  ExamDetailsData,
  ExamDetailsPagination,
  ExamDetailsFilters,
} from './types/examDetails';

// Exam Details Hook Factory
export {
  createUseExamDetails,
  createExamDetailsHook,
  transformStudent,
  mapBackendStatusToFrontend,
  handleExamDetailsFetchError,
  DEFAULT_EXAM_DETAILS_PAGINATION,
} from './hooks/useExamDetails';
export type {
  UseExamDetailsState,
  UseExamDetailsReturn,
} from './hooks/useExamDetails';

// Exam Details Layout Components
export {
  ExamDetailsHeader,
  ExamStatsCards,
  formatQuestions,
  ExamStudentsTable,
  createExamStudentsTableColumns,
  getExamStudentStatusBadgeAction,
  getExamStudentStatusDisplayText,
  ExamDetailsPage,
} from './components/ExamDetailsLayout';
export type {
  ExamDetailsHeaderProps,
  ExamStatsCardsProps,
  ExamStudentsTableProps,
  ExamDetailsPageProps,
} from './components/ExamDetailsLayout';

// EnemClassroomStartModal Component (in-classroom ENEM simulation)
export { default as EnemClassroomStartModal } from './components/EnemClassroomStartModal/EnemClassroomStartModal';
export type { EnemClassroomStartModalProps } from './components/EnemClassroomStartModal/EnemClassroomStartModal';
export {
  ENEM_CLASSROOM_LANGUAGE,
  ENEM_CLASSROOM_LANGUAGE_LABELS,
  ENEM_CLASSROOM_PARTICIPATION_STATUS,
} from './types/enemClassroom';
export type {
  EnemClassroomLanguage,
  EnemClassroomParticipationStatus,
  EnemClassroomSurveyQuestion,
  EnemClassroomExam,
  EnemClassroomSurveyAnswer,
  EnemClassroomParticipation,
  EnemClassroomCurrentResponse,
  EnemClassroomStartPayload,
  EnemClassroomStartResponse,
} from './types/enemClassroom';
