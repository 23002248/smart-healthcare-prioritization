"""
Model Training Script for the Heart Disease Risk Assessment Service.

Loads the UCI Cleveland Heart Disease dataset (from local files in ml-service/data/
if present, or automatically via ucimlrepo), preprocesses missing values, compares
RandomForestClassifier and LogisticRegression using 5-fold cross-validation and an
80/20 train-test split, and saves the trained Random Forest model to model.joblib.
"""

from pathlib import Path
import joblib
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import StratifiedKFold, cross_validate, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from ucimlrepo import fetch_ucirepo

FEATURE_COLUMNS = [
    "age",
    "sex",
    "cp",
    "trestbps",
    "chol",
    "fbs",
    "restecg",
    "thalach",
    "exang",
    "oldpeak",
    "slope",
    "ca",
    "thal",
]
TARGET_COLUMN = "num"

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
MODEL_PATH = BASE_DIR / "model.joblib"


def load_dataset() -> pd.DataFrame:
    """Load dataset from ml-service/data/ if available, else fetch from UCI ML Repo."""
    cleveland_path = DATA_DIR / "processed.cleveland.data"
    heart_csv_path = DATA_DIR / "heart.csv"

    if cleveland_path.exists():
        print(f"Loading local dataset: {cleveland_path}")
        columns = FEATURE_COLUMNS + [TARGET_COLUMN]
        return pd.read_csv(
            cleveland_path,
            header=None,
            names=columns,
            na_values="?",
        )

    if heart_csv_path.exists():
        print(f"Loading local dataset: {heart_csv_path}")
        df = pd.read_csv(heart_csv_path, na_values="?")
        if "target" in df.columns and TARGET_COLUMN not in df.columns:
            df = df.rename(columns={"target": TARGET_COLUMN})
        return df[FEATURE_COLUMNS + [TARGET_COLUMN]].copy()

    print("No local dataset found in ml-service/data/. Fetching UCI Cleveland dataset (id=45)...")
    dataset = fetch_ucirepo(id=45)
    X = dataset.data.features.copy()
    y = dataset.data.targets.iloc[:, 0].copy()
    df = X[FEATURE_COLUMNS].copy()
    df[TARGET_COLUMN] = y
    return df


def preprocess_dataset(df: pd.DataFrame) -> tuple[pd.DataFrame, pd.Series]:
    """Clean missing values in ca/thal and binarize the target variable."""
    df = df.replace("?", pd.NA).copy()

    for col in FEATURE_COLUMNS + [TARGET_COLUMN]:
        df[col] = pd.to_numeric(df[col], errors="coerce")

    # Impute missing values in 'ca' and 'thal' using the most frequent value (mode)
    for col in ["ca", "thal"]:
        if df[col].isna().any():
            most_frequent = df[col].mode(dropna=True)[0]
            missing_count = int(df[col].isna().sum())
            df[col] = df[col].fillna(most_frequent)
            print(f"Imputed {missing_count} missing value(s) in '{col}' with mode={most_frequent}")

    # Fallback median imputation if any other feature contains unexpected missing values
    for col in FEATURE_COLUMNS:
        if df[col].isna().any():
            median_val = df[col].median()
            df[col] = df[col].fillna(median_val)

    # Binarize target: 0 = no disease, 1 = disease (original values 1-4)
    X = df[FEATURE_COLUMNS]
    y = (df[TARGET_COLUMN] > 0).astype(int)
    return X, y


def evaluate_model(name: str, model, X_train, y_train, X_test, y_test, cv) -> None:
    """Run 5-fold cross-validation and print test-set classification metrics."""
    cv_results = cross_validate(
        model,
        X_train,
        y_train,
        cv=cv,
        scoring=["accuracy", "precision", "recall", "f1"],
    )

    model.fit(X_train, y_train)
    y_pred = model.predict(X_test)

    acc = accuracy_score(y_test, y_pred)
    prec = precision_score(y_test, y_pred, zero_division=0)
    rec = recall_score(y_test, y_pred, zero_division=0)
    f1 = f1_score(y_test, y_pred, zero_division=0)
    cm = confusion_matrix(y_test, y_pred)

    print(f"\n=== {name} ===")
    print(
        f"5-Fold CV (Train) -> Accuracy: {cv_results['test_accuracy'].mean():.4f}, "
        f"Precision: {cv_results['test_precision'].mean():.4f}, "
        f"Recall: {cv_results['test_recall'].mean():.4f}, "
        f"F1: {cv_results['test_f1'].mean():.4f}"
    )
    print(
        f"Test Set (20%)    -> Accuracy: {acc:.4f}, "
        f"Precision: {prec:.4f}, "
        f"Recall: {rec:.4f}, "
        f"F1: {f1:.4f}"
    )
    print("Confusion Matrix (rows=actual [0,1], cols=predicted [0,1]):")
    print(cm)


def main() -> None:
    df = load_dataset()
    print(f"Dataset shape: {df.shape[0]} rows, {df.shape[1] - 1} features")

    X, y = preprocess_dataset(df)
    print(f"Target distribution -> No disease (0): {(y == 0).sum()}, Disease (1): {(y == 1).sum()}")

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)

    rf_model = RandomForestClassifier(n_estimators=100, random_state=42)
    lr_model = Pipeline(
        [
            ("scaler", StandardScaler()),
            ("classifier", LogisticRegression(max_iter=1000, random_state=42)),
        ]
    )

    evaluate_model("RandomForestClassifier", rf_model, X_train, y_train, X_test, y_test, cv)
    evaluate_model("LogisticRegression", lr_model, X_train, y_train, X_test, y_test, cv)

    joblib.dump(rf_model, MODEL_PATH)
    print(f"\nSaved trained RandomForestClassifier to {MODEL_PATH}")


if __name__ == "__main__":
    main()
