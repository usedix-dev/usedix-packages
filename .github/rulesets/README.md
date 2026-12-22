# Repository settings

GitHub settings that can't live in a workflow file. The maintainer applies them with `gh`; agents only prepare them. Each command is idempotent, so running it again only re-asserts the setting.

## `main` ruleset

[`main.json`](main.json) protects the default branch:

- changes land only through a pull request, squash-merged, with every conversation resolved;
- zero required approvals, because GitHub forbids approving your own pull request;
- every job in `ci.yml` and `pr-title.yml` must pass, each required by its job name and reported by GitHub Actions;
- no force pushes, no deletion, linear history, and nobody on the bypass list.

Apply it only once every job it requires is on `main`: a required check that no workflow on a branch reports blocks that branch's pull request. Create the ruleset, or update it in place after editing `main.json`:

```sh
repo=usedix-dev/usedix-packages
id=$(gh api "repos/$repo/rulesets" --jq '.[] | select(.name == "main") | .id')
if [ -n "$id" ]; then
  gh api --method PUT "repos/$repo/rulesets/$id" --input .github/rulesets/main.json
else
  gh api --method POST "repos/$repo/rulesets" --input .github/rulesets/main.json
fi
```

For the same reason, add a job's name to `main.json` only after the job is on `main`, and rename both together.

The issue forms and the triage workflow apply the `needs-triage`, `bug` and `enhancement` labels, which must exist in the repository.

## Pull requests and Actions

```sh
repo=usedix-dev/usedix-packages

# Squash merges only; the PR title and body become the commit. Delete merged branches.
gh api --method PATCH "repos/$repo" \
  -F allow_squash_merge=true -F allow_merge_commit=false -F allow_rebase_merge=false \
  -f squash_merge_commit_title=PR_TITLE -f squash_merge_commit_message=PR_BODY \
  -F delete_branch_on_merge=true

# CI on a fork's pull request waits for the maintainer's approval, for every outside contributor.
gh api --method PUT "repos/$repo/actions/permissions/fork-pr-contributor-approval" \
  -f approval_policy=all_external_contributors

# Workflows get a read-only GITHUB_TOKEN by default and can't approve pull requests.
gh api --method PUT "repos/$repo/actions/permissions/workflow" \
  -f default_workflow_permissions=read -F can_approve_pull_request_reviews=false

# Private vulnerability reporting, which SECURITY.md points to.
gh api --method PUT "repos/$repo/private-vulnerability-reporting"
```
