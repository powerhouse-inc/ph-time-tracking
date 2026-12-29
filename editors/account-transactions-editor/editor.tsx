import { useState } from "react";
import { Button } from "@powerhousedao/document-engineering";
import { DocumentToolbar } from "@powerhousedao/design-system/connect";
import { toast } from "@powerhousedao/design-system/connect/toast";
import {
  setSelectedNode,
  useParentFolderForSelectedNode,
  useSelectedDrive,
  useDocumentsInSelectedDrive,
  dispatchActions,
} from "@powerhousedao/reactor-browser";
import { deleteNode } from "@powerhousedao/shared/document-drive";
import { generateId } from "document-model/core";
import { useSelectedAccountTransactionsDocument } from "../hooks/useAccountTransactionsDocument.js";
import {
  addTransaction,
  updateTransaction,
  deleteTransaction,
  setAccount,
} from "document-models/account-transactions";
import type {
  TransactionEntry,
  AddTransactionInput,
} from "document-models/account-transactions";
import { TransactionsTable } from "./components/TransactionsTable.js";
import { TransactionForm } from "./components/TransactionForm.js";
import { AccountSection } from "./components/AccountSection.js";
import { addNewTransfers } from "../shared/wallet-transfers.js";
import { actions as accountsActions } from "document-models/accounts";
import { isAccountsDocument } from "document-models/accounts";
import { isExpenseReportDocument } from "document-models/expense-report";
import { actions as expenseReportActions } from "document-models/expense-report";

type ViewMode = "list" | "add" | "edit";

export default function Editor() {
  const [document, dispatch] = useSelectedAccountTransactionsDocument();
  const parentFolder = useParentFolderForSelectedNode();
  const [selectedDrive] = useSelectedDrive();
  const allDocuments = useDocumentsInSelectedDrive();
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [editingTransaction, setEditingTransaction] =
    useState<TransactionEntry | null>(null);
  const [isLoadingTransactions, setIsLoadingTransactions] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  function handleClose() {
    setSelectedNode(parentFolder?.id);
  }

  function handleAddTransaction(values: Omit<AddTransactionInput, "id">) {
    dispatch(
      addTransaction({
        id: generateId(),
        ...values,
      }),
    );
    setViewMode("list");
  }

  function handleUpdateTransaction(
    values: AddTransactionInput | Omit<AddTransactionInput, "id">,
  ) {
    if ("id" in values) {
      dispatch(updateTransaction(values));
    }
    setViewMode("list");
    setEditingTransaction(null);
  }

  function handleDeleteTransaction(id: string) {
    if (window.confirm("Are you sure you want to delete this transaction?")) {
      dispatch(deleteTransaction({ id }));
    }
  }

  function handleEditClick(transaction: TransactionEntry) {
    setEditingTransaction(transaction);
    setViewMode("edit");
  }

  function handleCancelForm() {
    setViewMode("list");
    setEditingTransaction(null);
  }

  async function handleDeleteDocument() {
    if (!document) return;

    const confirmMessage =
      "Are you sure you want to delete this account transactions document? This will also remove all references to it from Accounts, Expense Reports, and Snapshot Reports.";
    if (!window.confirm(confirmMessage)) {
      return;
    }

    setIsDeleting(true);
    const documentId = document.header.id;

    try {
      for (const { header, state } of (allDocuments ?? []).filter(
        isAccountsDocument,
      )) {
        const changes = state.global.accounts
          .filter((account) => account.accountTransactionsId === documentId)
          .map((account) =>
            accountsActions.updateAccount({
              id: account.id,
              accountTransactionsId: null,
            }),
          );
        if (changes.length > 0) await dispatchActions(changes, header.id);
      }
      for (const { header, state } of (allDocuments ?? []).filter(
        isExpenseReportDocument,
      )) {
        const changes = state.global.wallets.flatMap((wallet) =>
          wallet.wallet && wallet.accountTransactionsDocumentId === documentId
            ? [
                expenseReportActions.updateWallet({
                  address: wallet.wallet,
                  accountTransactionsDocumentId: null,
                }),
              ]
            : [],
        );
        if (changes.length > 0) await dispatchActions(changes, header.id);
      }

      // Step 3: Note about Snapshot Reports
      // Snapshot Reports don't have an action to update accountTransactionsId,
      // so those references will remain but won't cause errors since the document is deleted

      // Step 4: Delete the document node from the drive
      if (selectedDrive?.header.id) {
        await dispatchActions(
          [deleteNode({ id: documentId })],
          selectedDrive.header.id,
        );
      }

      // Step 5: Navigate back to parent folder
      setSelectedNode(parentFolder?.id);
    } catch (error) {
      console.error("Error deleting account transactions document:", error);
      toast(
        `Failed to delete document: ${error instanceof Error ? error.message : "Unknown error"}`,
        { type: "error" },
      );
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleFetchTransactions() {
    const { account, transactions } = document.state.global;
    if (!account.account) {
      toast("Set the account's address first", { type: "warning" });
      return;
    }
    setIsLoadingTransactions(true);
    try {
      const added = await addNewTransfers(
        selectedDrive?.header.id ?? "",
        document.header.id,
        account.account,
        { transactions },
      );
      toast(
        added > 0 ? `Added ${added} new transactions` : "No new transactions",
        { type: "success" },
      );
    } catch (error) {
      toast(error instanceof Error ? error.message : String(error), {
        type: "error",
      });
    } finally {
      setIsLoadingTransactions(false);
    }
  }

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      <DocumentToolbar />
      <div className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-gray-900">
          Account Transactions
        </h1>
        <Button
          onClick={handleDeleteDocument}
          disabled={isDeleting}
          className="bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg font-medium shadow-sm transition-colors"
        >
          {isDeleting ? "Deleting..." : "Delete Document"}
        </Button>
      </div>

      <div className="flex-1 overflow-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <AccountSection
            account={document.state.global.account}
            hasFetchedTransactions={
              (document.state.global.transactions || []).length > 0
            }
            onSetAccount={(address, name) => {
              dispatch(
                setAccount({
                  id: generateId(),
                  account: address || "",
                  name: name || "",
                }),
              );
            }}
          />

          <div className="mt-8">
            {viewMode === "list" && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-semibold text-gray-900">
                      Transactions ({document.state.global.transactions.length})
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                      Manage account transactions with details and budgets. Only
                      new transactions will be added when fetching.
                    </p>
                  </div>
                  <div className="flex space-x-3">
                    <Button
                      onClick={handleFetchTransactions}
                      disabled={
                        isLoadingTransactions ||
                        !document.state.global.account?.account
                      }
                      className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white px-6 py-2.5 rounded-lg font-medium shadow-sm transition-colors"
                    >
                      {isLoadingTransactions
                        ? "Fetching..."
                        : "Fetch New Transactions"}
                    </Button>
                    <Button
                      onClick={() => setViewMode("add")}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg font-medium shadow-sm transition-colors"
                    >
                      Add Transaction
                    </Button>
                  </div>
                </div>

                <TransactionsTable
                  transactions={document.state.global.transactions}
                  onEdit={handleEditClick}
                  onDelete={handleDeleteTransaction}
                />
              </div>
            )}

            {viewMode === "add" && (
              <div className="max-w-3xl">
                <div className="mb-6">
                  <h2 className="text-2xl font-semibold text-gray-900">
                    Add New Transaction
                  </h2>
                  <p className="mt-1 text-sm text-gray-600">
                    Fill in the transaction details below
                  </p>
                </div>
                <TransactionForm
                  budgets={document.state.global.budgets}
                  onSubmit={handleAddTransaction}
                  onCancel={handleCancelForm}
                />
              </div>
            )}

            {viewMode === "edit" && editingTransaction && (
              <div className="max-w-3xl">
                <div className="mb-6">
                  <h2 className="text-2xl font-semibold text-gray-900">
                    Edit Transaction
                  </h2>
                  <p className="mt-1 text-sm text-gray-600">
                    Update the transaction details below
                  </p>
                </div>
                <TransactionForm
                  transaction={editingTransaction}
                  budgets={document.state.global.budgets}
                  onSubmit={handleUpdateTransaction}
                  onCancel={handleCancelForm}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
