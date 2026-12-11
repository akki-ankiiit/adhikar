import React from "react";
import {
  House,
  MagnifyingGlass,
  Scan as PhScan,
  QrCode as PhQrCode,
  Bell as PhBell,
  ClockCounterClockwise,
  CaretLeft,
  CaretRight,
  CaretDown,
  ArrowLeft as PhArrowLeft,
  ArrowUpRight as PhArrowUpRight,
  ArrowRight as PhArrowRight,
  Plus as PhPlus,
  X as PhX,
  Briefcase,
  Megaphone as PhMegaphone,
  Archive as PhArchive,
  FlowerLotus,
  Medal,
  Fire,
  Target as PhTarget,
  Package as PhPackage,
  MapPin as PhMapPin,
  CalendarBlank,
  Ruler as PhRuler,
  SquaresFour,
  Rows,
  Check as PhCheck,
  Checks,
  CheckCircle as PhCheckCircle,
  DownloadSimple,
  UploadSimple,
  Camera as PhCamera,
  Image as PhImage,
  File as PhFile,
  Buildings,
  TrendUp,
  Users as PhUsers,
  Coins as PhCoins,
  ChartLineUp,
  AirplaneTilt,
  Heart as PhHeart,
  ShareNetwork,
  Gift as PhGift,
  ShieldCheck as PhShieldCheck,
  ArrowsOut,
  MapTrifold,
} from "@phosphor-icons/react";

const make = (Icon, defaults = {}) =>
  function AppIcon({ strokeWidth, size = 20, weight, ...rest }) {
    const w =
      weight ||
      defaults.weight ||
      (strokeWidth >= 2 ? "bold" : strokeWidth && strokeWidth <= 1.2 ? "light" : "regular");
    return <Icon size={size} weight={w} {...rest} />;
  };

export const Home = make(House);
export const QrCode = make(PhQrCode);
export const Search = make(MagnifyingGlass);
export const ScanLine = make(PhScan);
export const Bell = make(PhBell);
export const History = make(ClockCounterClockwise);
export const ChevronLeft = make(CaretLeft);
export const ChevronRight = make(CaretRight);
export const ChevronDown = make(CaretDown);
export const ArrowLeft = make(PhArrowLeft);
export const ArrowUpRight = make(PhArrowUpRight);
export const ArrowRight = make(PhArrowRight);
export const Plus = make(PhPlus);
export const X = make(PhX);
export const BriefcaseBusiness = make(Briefcase);
export const Megaphone = make(PhMegaphone);
export const Archive = make(PhArchive);
export const Flower2 = make(FlowerLotus);
export const Award = make(Medal);
export const Flame = make(Fire);
export const Target = make(PhTarget);
export const Package = make(PhPackage);
export const MapPin = make(PhMapPin);
export const CalendarDays = make(CalendarBlank);
export const Ruler = make(PhRuler);
export const LayoutGrid = make(SquaresFour);
export const Rows3 = make(Rows);
export const Check = make(PhCheck, { weight: "bold" });
export const CheckCheck = make(Checks);
export const CheckCircle2 = make(PhCheckCircle, { weight: "fill" });
export const Download = make(DownloadSimple);
export const Upload = make(UploadSimple);
export const Camera = make(PhCamera);
export const Image = make(PhImage);
export const File = make(PhFile);
export const Building2 = make(Buildings);
export const TrendingUp = make(TrendUp);
export const Users = make(PhUsers);
export const Coins = make(PhCoins);
export const ChartNoAxesCombined = make(ChartLineUp);
export const Plane = make(AirplaneTilt);
export const Heart = make(PhHeart);
export const Share2 = make(ShareNetwork);
export const Gift = make(PhGift);
export const ShieldCheck = make(PhShieldCheck);
export const Maximize2 = make(ArrowsOut);
export const Map = make(MapTrifold);
