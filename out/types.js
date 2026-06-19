"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ErrorSeverity = exports.DifficultyLevel = exports.HintLevel = exports.FileType = exports.ComplexityLevel = exports.ProjectType = exports.ProgrammingLanguage = void 0;

var ProgrammingLanguage;
(function (ProgrammingLanguage) {
    ProgrammingLanguage["JAVA"] = "java";
    ProgrammingLanguage["PYTHON"] = "python";
    ProgrammingLanguage["JAVASCRIPT"] = "javascript";
    ProgrammingLanguage["TYPESCRIPT"] = "typescript";
    ProgrammingLanguage["GO"] = "go";
    ProgrammingLanguage["CPP"] = "cpp";
    ProgrammingLanguage["C"] = "c";
    ProgrammingLanguage["RUST"] = "rust";
    ProgrammingLanguage["RUBY"] = "ruby";
    ProgrammingLanguage["PHP"] = "php";
    ProgrammingLanguage["UNKNOWN"] = "unknown";
})(ProgrammingLanguage = exports.ProgrammingLanguage || (exports.ProgrammingLanguage = {}));

var ProjectType;
(function (ProjectType) {
    ProjectType["WEB_APP"] = "web_app";
    ProjectType["CLI_TOOL"] = "cli_tool";
    ProjectType["LIBRARY"] = "library";
    ProjectType["API_SERVICE"] = "api_service";
    ProjectType["DATA_PROCESSING"] = "data_processing";
    ProjectType["UNKNOWN"] = "unknown";
})(ProjectType = exports.ProjectType || (exports.ProjectType = {}));

var ComplexityLevel;
(function (ComplexityLevel) {
    ComplexityLevel["SIMPLE"] = "simple";
    ComplexityLevel["MEDIUM"] = "medium";
    ComplexityLevel["COMPLEX"] = "complex";
    ComplexityLevel["VERY_COMPLEX"] = "very_complex";
})(ComplexityLevel = exports.ComplexityLevel || (exports.ComplexityLevel = {}));

var FileType;
(function (FileType) {
    FileType["SOURCE"] = "source";
    FileType["CONFIG"] = "config";
    FileType["RESOURCE"] = "resource";
    FileType["TEST"] = "test";
    FileType["DOCUMENTATION"] = "documentation";
    FileType["BUILD"] = "build";
    FileType["SCRIPT"] = "script";
})(FileType = exports.FileType || (exports.FileType = {}));

var HintLevel;
(function (HintLevel) {
    HintLevel["FULL"] = "full";
    HintLevel["PARTIAL"] = "partial";
    HintLevel["MINIMAL"] = "minimal";
})(HintLevel = exports.HintLevel || (exports.HintLevel = {}));

var DifficultyLevel;
(function (DifficultyLevel) {
    DifficultyLevel["EASY"] = "easy";
    DifficultyLevel["MEDIUM"] = "medium";
    DifficultyLevel["HARD"] = "hard";
    DifficultyLevel["EXPERT"] = "expert";
})(DifficultyLevel = exports.DifficultyLevel || (exports.DifficultyLevel = {}));

var ErrorSeverity;
(function (ErrorSeverity) {
    ErrorSeverity["ERROR"] = "error";
    ErrorSeverity["WARNING"] = "warning";
    ErrorSeverity["INFO"] = "info";
})(ErrorSeverity = exports.ErrorSeverity || (exports.ErrorSeverity = {}));