/**
 * AWS サーバーレス特化クイズ — 問題データファイル
 *
 * 目的: AWSサービスの組み合わせを見て、ユースケースを答える「逆引き形式」クイズ。
 *       サーバーレスに完全特化し、「なぜこの組み合わせがこのユースケースを実現するのか」
 *       の深い理解を促す。
 *
 * 作成者: Sekimoto Naoto
 * 作成日: 2026-04-19
 *
 * 参照ドキュメント:
 *   - AWS Lambda Developer Guide (Context7: /websites/aws_amazon_lambda_dg)
 *   - 正確な数値・仕様（タイムアウト・バッチサイズ・制限値）はドキュメントに基づく
 */

const QUESTIONS = [

  // ============================================================
  // BEGINNER（初学レベル）— 15問
  // ============================================================

  {
    id: 1,
    level: 'beginner',
    category: 'Lambda基礎',
    services: ['Lambda', 'API Gateway'],
    usecase: 'HTTPリクエストを受け付けてサーバー管理なしでビジネスロジックを実行するシンプルなAPIを作る',
    roles: {
      'Lambda':      'ビジネスロジックを実行。コードをアップするだけでAWSが実行環境・スケーリングを管理',
      'API Gateway': 'HTTPSエンドポイントを提供。認証・レート制限・リクエストルーティングを担当'
    },
    flow: 'クライアント → API Gateway（受付・認証・スロットリング）→ Lambda（処理）→ レスポンス返却',
    why: 'API GatewayがHTTPの窓口を担うことでLambdaはビジネスロジックだけに集中できる。サーバーのプロビジョニング・スケーリング・OS管理がすべて不要になり、リクエスト数に応じた完全な自動スケールを実現できる。',
    tip: 'API Gateway REST APIのタイムアウト上限は29秒。Lambdaの最大実行時間は15分なので、長時間処理には非同期パターン（SQSキュー経由など）への切り替えが必要。'
  },

  {
    id: 2,
    level: 'beginner',
    category: 'イベント駆動',
    services: ['Lambda', 'S3'],
    usecase: 'S3にファイルがアップロードされた瞬間にサムネイル生成や形式変換などの後処理を自動実行する',
    roles: {
      'Lambda': 'S3イベント通知をトリガーに起動し、ファイル変換・加工・メタデータ登録などを実行',
      'S3':     'ファイルの永続ストレージ兼イベントソース。オブジェクト作成・削除・更新でLambdaを呼び出す'
    },
    flow: 'ファイルアップロード → S3イベント発行 → Lambda起動（非同期）→ 処理済みファイルをS3に保存',
    why: 'S3のイベント通知がLambdaを直接トリガーするため、ポーリングが不要。ファイルが届いた瞬間にゼロから処理が走るイベント駆動アーキテクチャをサーバーレスで実現できる。',
    tip: 'S3→Lambda呼び出しは非同期。Lambdaが失敗しても自動リトライが最大2回走る。処理失敗を検知したい場合はDestinationsかDLQを設定する。'
  },

  {
    id: 3,
    level: 'beginner',
    category: '非同期処理',
    services: ['Lambda', 'SQS'],
    usecase: 'キューに溜まったメッセージを順番にポーリングして、バックプレッシャーを効かせながら非同期処理する',
    roles: {
      'Lambda': 'SQSキューをポーリングしてバッチ（最大10,000件）単位でメッセージを取得・処理',
      'SQS':    'メッセージのバッファリングとデカップリング。処理失敗時はメッセージを可視性タイムアウト後に再配信'
    },
    flow: 'プロデューサー → SQSキュー（バッファ）→ Lambda（ポーリング・バッチ処理）→ 成功時メッセージ削除',
    why: 'SQSがキューで需要を平滑化するため、トラフィックスパイク時もLambdaの同時実行数が急増しない。処理失敗したメッセージはSQSが保持し続けるので、データロストなく再処理できる。',
    tip: 'LambdaのSQSトリガーはデフォルトのバッチサイズが10件。最大10,000件まで拡張可能。標準キューはAt-Least-Once配信なので、Lambda側でべき等性の設計が必要。'
  },

  {
    id: 4,
    level: 'beginner',
    category: 'データ永続化',
    services: ['Lambda', 'DynamoDB'],
    usecase: 'サーバーレスAPIのデータ永続化層として、管理不要なNoSQLデータベースに読み書きする',
    roles: {
      'Lambda':   'APIロジックを実行し、DynamoDB SDKを通じて読み書き・クエリを発行',
      'DynamoDB': 'フルマネージドのNoSQLストア。自動スケール・レプリケーション・バックアップをAWSが管理'
    },
    flow: 'クライアント → Lambda（APIロジック）→ DynamoDB（読み書き）→ レスポンス返却',
    why: 'DynamoDBもLambdaと同じくサーバーレスで自動スケールするため、両者を組み合わせると管理コンポーネントがゼロのフルサーバーレスAPIが完成する。接続プール管理も不要。',
    tip: 'Lambda→DynamoDB接続はHTTPS（AWS SDK経由）なのでコネクション枯渇の心配がない。RDSと異なりコネクションプーリング問題が起きないのがサーバーレス向きな理由。'
  },

  {
    id: 5,
    level: 'beginner',
    category: '通知・ファンアウト',
    services: ['Lambda', 'SNS'],
    usecase: 'あるイベント発生時に複数のエンドポイント（メール・SMS・Lambdaなど）へ同時に通知をファンアウトする',
    roles: {
      'Lambda': '処理完了や異常検知などのイベントを検知し、SNSトピックへメッセージをパブリッシュ',
      'SNS':    'pub/subメッセージングハブ。トピックにサブスクライブされた全エンドポイントへ並行配信'
    },
    flow: 'イベント発生 → Lambda（検知・パブリッシュ）→ SNSトピック → 複数サブスクライバーへ並行配信',
    why: 'SNSがファンアウトを担うためLambdaは「通知したい」という意図だけをSNSに伝えればよく、送信先の増減にコードが影響を受けない。新しいサブスクライバー追加もコード変更なしで実現できる。',
    tip: 'SNSはAt-Least-Onceデリバリ。Lambda→SNS→Lambdaのパターンでは各Lambdaの処理がべき等になるよう設計する。最大10MBのメッセージは送れないため大容量はS3参照渡しで対応。'
  },

  {
    id: 6,
    level: 'beginner',
    category: 'スケジュール実行',
    services: ['Lambda', 'EventBridge'],
    usecase: 'cron式またはrate式で定期的にLambdaを起動してバッチ処理・レポート生成・クリーンアップを自動実行する',
    roles: {
      'Lambda':      '定期実行したいバッチロジックを保持。スケジュール通りにAWSから起動される',
      'EventBridge': 'マネージドスケジューラー。cron/rate式に従いLambdaへイベントを発行'
    },
    flow: 'EventBridgeスケジュール起動 → Lambda（バッチ処理）→ 完了',
    why: 'cronサーバーを立てる必要がなく、EventBridgeのルール1件だけで定期実行が完結する。スケジュール管理・再起動・冗長化のインフラを一切持たずに「毎日0時に実行」などを実現できる。',
    tip: 'EventBridgeルールのスケジュールはUTCベース。cron(0 15 * * ? *)はUTC15時＝JST翌0時になる。日本時間指定にはEventBridge Schedulerのタイムゾーン設定を使う方が直感的。'
  },

  {
    id: 7,
    level: 'beginner',
    category: '認証・認可',
    services: ['Lambda', 'Cognito', 'API Gateway'],
    usecase: 'ユーザー認証・JWTトークン発行をCognitoに任せ、APIの保護と認証済みユーザーのみへのアクセス制御を実現する',
    roles: {
      'Lambda':      'ビジネスロジックを実行。Cognitoが検証済みのユーザー情報をコンテキストとして受け取る',
      'Cognito':     'ユーザープール管理・サインイン・JWTトークン発行・リフレッシュを担当',
      'API Gateway': 'CognitoオーソライザーとしてJWTを検証し、無効リクエストをLambda到達前に拒否'
    },
    flow: 'クライアント → Cognitoでサインイン（JWTトークン取得）→ API Gateway（JWT検証）→ Lambda（処理）',
    why: 'API GatewayがCognitoと連携してJWT検証を肩代わりするため、Lambdaに認証コードを書かずに済む。Cognitoがユーザー管理の複雑さ（パスワードリセット・MFA・OAuthなど）を吸収する。',
    tip: 'Cognito JWTはデフォルトで1時間有効。API Gatewayのオーソライザーキャッシュ（TTL最大3600秒）を活用すると、トークン検証のレイテンシとCognito呼び出しコストを削減できる。'
  },

  {
    id: 8,
    level: 'beginner',
    category: 'エッジ処理',
    services: ['S3', 'CloudFront', 'Lambda@Edge'],
    usecase: 'S3の静的コンテンツをCDN配信しつつ、エッジでリクエスト書き換え・A/Bテスト・認証チェックを行う',
    roles: {
      'S3':           '静的コンテンツ（HTML・CSS・JS・画像）のオリジンストレージ',
      'CloudFront':   '世界中のエッジロケーションでコンテンツをキャッシュ・配信してレイテンシを最小化',
      'Lambda@Edge':  'エッジで実行。Viewer/Origin リクエスト・レスポンスの4フェーズでロジックを挿入'
    },
    flow: 'ユーザー → CloudFrontエッジ → Lambda@Edge（リクエスト加工）→ S3 or キャッシュ → Lambda@Edge（レスポンス加工）→ ユーザー',
    why: 'Lambda@Edgeがエッジでロジックをオリジンまでリクエストを飛ばす前に実行するため、オリジン往復レイテンシを削減できる。A/Bテストや認証をエッジで完結させることで全体のレスポンスが速くなる。',
    tip: 'Lambda@Edgeの最大実行時間はViewer側5秒・Origin側30秒（通常Lambdaの最大15分とは全く異なる）。関数はus-east-1にのみデプロイし、CloudFrontが各エッジにレプリケートする。'
  },

  {
    id: 9,
    level: 'beginner',
    category: 'メール送信',
    services: ['Lambda', 'SES'],
    usecase: 'フォーム送信・注文確認・パスワードリセットなどのトリガーに応じてサーバーレスでトランザクションメールを送信する',
    roles: {
      'Lambda': 'メール送信トリガーを検知し、宛先・件名・本文を組み立ててSES APIを呼び出す',
      'SES':    'マネージドメール送信サービス。DKIM署名・バウンス管理・送信レート制御を担当'
    },
    flow: 'イベント発生（フォーム送信など）→ Lambda（メール内容組み立て）→ SES（送信・配信管理）→ 受信者',
    why: 'SMTPサーバーやメール送信インフラを持たずに済む。LambdaがSES APIをコールするだけで、DKIM・SPF設定済みの信頼性の高いメールを送信できる。送信量に応じた完全従量課金。',
    tip: 'SESはデフォルトでサンドボックスモード。本番利用には送信制限解除のリクエストが必要。バウンス率・苦情率が高いとSESアカウントが停止されるため、メールリスト管理が重要。'
  },

  {
    id: 10,
    level: 'beginner',
    category: '設定管理',
    services: ['Lambda', 'SSM Parameter Store'],
    usecase: 'データベース接続文字列やAPIエンドポイントなどの設定値をコードに埋め込まずに安全かつ動的に取得する',
    roles: {
      'Lambda':              '起動時またはリクエスト時にParameter StoreからAPIコールで設定値を取得して使用',
      'SSM Parameter Store': '設定値を階層型パスで一元管理。標準パラメータは無料、SecureStringはKMSで暗号化'
    },
    flow: 'Lambda起動 → Parameter Store（GetParameter API）→ 設定値取得 → ビジネスロジック実行',
    why: '設定値をコードやLambda環境変数に直書きしないことで、環境ごとの切り替えが容易になり、機密情報の漏洩リスクも下がる。IAMポリシーで「このLambdaだけが読める」という細かい制御も可能。',
    tip: 'Parameter StoreへのAPIコールはLambda実行ごとにコストと遅延が発生する。AWS Lambda Power Toolsのパラメータユーティリティを使えばTTL付きキャッシュで取得頻度を減らせる。'
  },

  {
    id: 11,
    level: 'beginner',
    category: 'ファイルアップロード',
    services: ['API Gateway', 'Lambda', 'S3'],
    usecase: 'クライアントからのファイルアップロードを受け付け、バリデーション後にS3へ安全に保存するAPIを構築する',
    roles: {
      'API Gateway': 'マルチパートアップロードまたはPresigned URL発行のHTTPエンドポイントを提供',
      'Lambda':      'アップロードファイルのバリデーション・ウイルススキャン呼び出し・メタデータ登録を実行',
      'S3':          '最終的なファイルの永続ストレージ。大容量ファイルはPresigned URLで直接アップロード'
    },
    flow: 'クライアント → API Gateway → Lambda（バリデーション・Presigned URL生成）→ クライアントがS3に直接PUT',
    why: 'LambdaはファイルをメモリやEphemeral storageで保持するため、大容量ファイルを経由させるのは非効率。Presigned URLをLambdaが発行しクライアントが直接S3にPUTすることで、Lambda経由のデータ転送ボトルネックを回避できる。',
    tip: 'API Gatewayのリクエストボディ上限は10MB。それ以上はPresigned URLパターン必須。S3のマルチパートアップロードは5GBを超えるファイルに自動的に適用される。'
  },

  {
    id: 12,
    level: 'beginner',
    category: '可観測性',
    services: ['Lambda', 'CloudWatch Logs'],
    usecase: 'サーバーレスアプリのログを一元収集し、エラー検知・メトリクスアラーム・ダッシュボードで運用監視を行う',
    roles: {
      'Lambda':          'stdout/stderrへの出力が自動的にCloudWatch Logsに送られる。構造化ログ（JSON）推奨',
      'CloudWatch Logs': 'ロググループ・ログストリームで関数ごとにログを管理。メトリクスフィルターでアラームも設定可能'
    },
    flow: 'Lambda実行 → stdout出力 → CloudWatch Logsへ自動転送 → メトリクスフィルター → アラーム通知',
    why: 'Lambdaはサーバーへのアクセスがないためログ集約が特に重要。CloudWatch Logsは設定不要で自動連携されるため、ロギングエージェントのセットアップなしに即座に可観測性を確保できる。',
    tip: 'ログは自動的にロググループ/aws/lambda/{関数名}に格納される。デフォルトは保持期間が無制限でコストがかさむため、本番では保持期間（例：30日）を明示的に設定すること。'
  },

  {
    id: 13,
    level: 'beginner',
    category: '機密情報管理',
    services: ['Lambda', 'Secrets Manager'],
    usecase: 'データベースパスワード・OAuthクライアントシークレットなどの機密情報を安全に保存し、Lambdaから動的に取得する',
    roles: {
      'Lambda':          'Secrets Manager APIを呼び出してシークレットを実行時に取得。環境変数には機密値を持たない',
      'Secrets Manager': 'シークレットの暗号化保存（KMS使用）・バージョン管理・自動ローテーションを提供'
    },
    flow: 'Lambda起動 → Secrets Manager（GetSecretValue API）→ 復号済みシークレット取得 → DB接続など',
    why: 'Secrets Managerは自動ローテーション機能を持つため、パスワード変更をコード変更なしで実現できる。SSM Parameter Storeより高コストだが、DB認証情報の自動ローテーションが必要な場合はSecrets Managerが適切。',
    tip: 'Secrets ManagerはAWS Lambda Power ToolsのParametersユーティリティでキャッシュ可能。ローテーション中にLambdaが古いシークレットでDB接続失敗した場合のリトライロジックも実装が必要。'
  },

  {
    id: 14,
    level: 'beginner',
    category: '可観測性',
    services: ['Lambda', 'X-Ray'],
    usecase: 'サーバーレスアプリの各コンポーネントの実行時間・エラー・レイテンシをトレースして、パフォーマンスボトルネックを特定する',
    roles: {
      'Lambda':  'X-Ray SDKを組み込むかアクティブトレーシングを有効化してセグメント・サブセグメントを記録',
      'X-Ray':   '分散トレースを収集・可視化。サービスマップでAPI Gateway→Lambda→DynamoDBの遅延を一覧表示'
    },
    flow: 'リクエスト → X-Ray（トレースID付与）→ API Gateway・Lambda・DynamoDBで各セグメント記録 → X-Rayコンソールで可視化',
    why: 'Lambdaはサーバーへのアクセスがなく、複数のAWSサービスを組み合わせるため障害箇所の特定が困難。X-Rayが全呼び出しを1本のトレースとして束ね、どのコンポーネントで遅延が発生しているかを視覚化できる。',
    tip: 'X-Rayのアクティブトレーシングを有効にするとLambda実行ロールにxray:PutTraceSegmentsとxray:PutTelemetryRecordsの権限が必要。サンプリングレートはデフォルト5%（最初のリクエスト+以降1秒1件）。'
  },

  {
    id: 15,
    level: 'beginner',
    category: '非同期デカップリング',
    services: ['Lambda', 'Lambda（非同期呼び出し）'],
    usecase: '重い後処理を呼び出し元のLambdaから切り離し、レスポンスを返した後にバックグラウンドで非同期実行する',
    roles: {
      'Lambda（呼び出し元）': 'InvocationTypeをEventに指定して後続Lambdaを非同期キック。即座にHTTP 202を返してレスポンスタイムを短縮',
      'Lambda（後続処理）':   '非同期で起動され、重い処理（画像解析・外部API呼び出しなど）をバックグラウンドで実行'
    },
    flow: 'クライアント → Lambda A（軽い処理＋非同期キック）→ 即座に202返却 → Lambda B（重い処理を非同期実行）',
    why: 'API Gatewayの29秒タイムアウト制限を超える処理を非同期化することで、ユーザー体験を損なわずに重い処理をバックグラウンドで完結させられる。呼び出し元と後続処理を疎結合にできる。',
    tip: '非同期呼び出し（Event型）はLambdaが最大2回リトライ。失敗を確実に補足したい場合はDestinations（成功・失敗先のSQS/SNS/Lambdaを指定）またはDLQを設定する。'
  },

  // ============================================================
  // INTERMEDIATE（中級レベル）— 15問
  // ============================================================

  {
    id: 16,
    level: 'intermediate',
    category: 'エラーハンドリング',
    services: ['Lambda', 'SQS', 'DLQ'],
    usecase: '処理に失敗したメッセージを安全に保全し、本流のキューを詰まらせずに後から原因分析・再処理できる仕組みを作る',
    roles: {
      'Lambda':  'SQSメッセージを処理。例外をスローするとメッセージの削除を行わず可視性タイムアウト後にキューへ戻る',
      'SQS':     'maxReceiveCount回（設定可能）リトライ後に処理できなかったメッセージをDLQに転送',
      'DLQ':     '毒メッセージを隔離するデッドレターキュー。本流キューをブロックせず、後から調査・再投入が可能'
    },
    flow: 'SQS → Lambda（失敗）→ 可視性タイムアウト後に再配信 → maxReceiveCount超過 → DLQ（隔離・保全）',
    why: '失敗したメッセージがDLQに隔離されることで、正常なメッセージの処理を止めずに運用を継続できる。DLQのメッセージを見て原因を修正後、Redrive Policy（再処理）でDLQから本流に戻せる。',
    tip: 'DLQはSQSキュー本体と同じリージョンに作成する必要がある。LambdaのDLQ設定とSQSのRedrive Policyは別物。SQSトリガー経由の場合はSQSキュー側にDLQ（Redrive Policy）を設定するのが正しい。'
  },

  {
    id: 17,
    level: 'intermediate',
    category: 'エラーハンドリング',
    services: ['Lambda', 'Destinations（SQS/SNS）'],
    usecase: 'Lambda非同期実行の成功・失敗に応じて、それぞれ異なるSQSキューやSNSトピックへ結果を自動ルーティングする',
    roles: {
      'Lambda':              '非同期呼び出しされ処理を実行。成功・失敗の結果メタデータをDestinationsへ送る',
      'Destinations（SQS/SNS）': '成功用と失敗用の送信先を別々に設定可能。リトライ完了後の最終結果がルーティングされる'
    },
    flow: 'Lambda非同期実行 → 成功 → OnSuccess DestinationのSQS/SNS → 後続処理\n                    → 失敗（全リトライ後）→ OnFailure DestinationのSQS/SNS → 障害対応フロー',
    why: 'DLQが「失敗したイベント原本」しか保存しないのに対し、Destinationsは成功・失敗両方の結果メタデータ（リクエスト内容・エラー詳細・試行回数）をルーティングできるため、より詳細な後続ワークフローを組める。',
    tip: 'Lambda Destinationsが使えるのは非同期呼び出しとSQS/Kinesis/DynamoStreams/Kafkaのイベントソースマッピングのみ。同期呼び出し（RequestResponse）では使用不可。DLQとDestinationsは同時設定可能だが役割を分けて設計する。'
  },

  {
    id: 18,
    level: 'intermediate',
    category: 'ワークフロー',
    services: ['Step Functions', 'Lambda（複数）'],
    usecase: '複数Lambdaを順序・条件分岐・並列・エラーリトライを含む形でオーケストレーションして、複雑なビジネスプロセスを信頼性高く実行する',
    roles: {
      'Step Functions':  'ステートマシンとしてワークフロー全体を管理。各ステートの遷移・リトライ・タイムアウト・エラーキャッチを定義',
      'Lambda（複数）':  '個々の処理ステップを実装。入力を受け取り処理結果を返すだけの単一責務関数として設計'
    },
    flow: 'トリガー → Step Functions（ステートマシン開始）→ Lambda A → Lambda B（条件分岐）→ Lambda C/D（並列）→ 完了',
    why: 'Lambdaを直接連鎖させると各Lambdaにリトライ・タイムアウト・エラーハンドリングのロジックが分散して複雑になる。Step Functionsがオーケストレーション責務を一手に引き受けることで、各Lambdaをシンプルな処理ユニットに保てる。',
    tip: 'Step Functions StandardワークフローはStandard: 最大実行時間1年・状態遷移ごとに課金（$0.025/1000回）。ステートマシンの定義はAmazon States Language（ASL）またはCDK/SAMのHigh-levelな記述で管理できる。'
  },

  {
    id: 19,
    level: 'intermediate',
    category: 'データベース接続',
    services: ['Lambda', 'RDS Proxy'],
    usecase: 'Lambdaから大量の同時接続が来てもRDSの接続数上限を超えないよう、コネクションプールを共有してRDS接続を安定させる',
    roles: {
      'Lambda':    'RDS Proxyのエンドポイントに接続。Proxy側でコネクションが管理されるためLambdaは接続を意識しない',
      'RDS Proxy': 'コネクションプーリングを担当。数千のLambda同時実行からの接続を少数のRDS接続に多重化'
    },
    flow: 'Lambda（多数同時実行）→ RDS Proxy（コネクションプール管理）→ RDS（少数の実際の接続）',
    why: 'LambdaはスケールアウトするたびにRDSへ新規接続を張ろうとする。RDSのmax_connectionsを超えると接続エラーが多発するが、RDS ProxyがコネクションをプールしてRDS側接続数を抑制し、この問題を根本解決できる。',
    tip: 'RDS ProxyはIAM認証をサポートし、Secrets Managerと連携してDB認証情報の自動ローテーションも可能。ProxyのエンドポイントはVPC内にのみ配置されるため、LambdaもVPC内に配置する必要がある。'
  },

  {
    id: 20,
    level: 'intermediate',
    category: 'イベントルーティング',
    services: ['EventBridge Pipes', 'Lambda'],
    usecase: 'DynamoDB StreamsやSQSからのイベントをフィルタリング・変換してから、対象Lambdaだけに配信するイベントパイプラインを構築する',
    roles: {
      'EventBridge Pipes': 'ソース（SQS/DynamoDB Streams等）とターゲット（Lambda等）をフィルター・エンリッチメント・変換付きで接続',
      'Lambda':            'Pipesによって必要なイベントのみが配信される。不要なイベントの処理コードが不要になる'
    },
    flow: 'イベントソース → EventBridge Pipes（フィルタ → 変換 → エンリッチメント）→ Lambda（必要イベントのみ）',
    why: 'EventBridge Pipesがフィルタと変換をLambdaの外で担うため、Lambdaのコードからイベント選別ロジックをなくせる。無関係なイベントをLambdaが受け取って早期リターンするムダな呼び出しとコストを排除できる。',
    tip: 'EventBridge Pipesのフィルタリングはソースから届く前に適用されるため、フィルタで弾かれたイベントはLambda呼び出しが発生しない。これにより不要な呼び出しコストと処理遅延を削減できる。'
  },

  {
    id: 21,
    level: 'intermediate',
    category: 'ストレージ',
    services: ['Lambda', 'EFS'],
    usecase: '複数のLambda関数間で大容量の一時ファイルや機械学習モデルを共有し、実行またぎでデータを永続化する',
    roles: {
      'Lambda': 'VPC内に配置してEFSアクセスポイントをマウント。/mntパス経由でファイルシステムを読み書き',
      'EFS':    'NFS互換の共有ファイルシステム。複数Lambda同時実行からの並行アクセスをサポート'
    },
    flow: 'Lambda（複数インスタンス）→ EFS（共有ファイルシステム）→ 大容量ファイル・モデルを読み書き',
    why: 'LambdaのEphemeral storage（/tmp）は最大10GBで関数インスタンスローカル。EFSを使えば複数Lambda間でテラバイト規模のデータを共有でき、MLモデルの共有ロードなどメモリ節約も実現できる。',
    tip: 'EFSをLambdaで使うにはVPC内配置が必須。コールドスタートがVPC附属により遅くなる点に注意。EFSはスループットモード（バースト/プロビジョニング）の選択によりコストとパフォーマンスが大きく変わる。'
  },

  {
    id: 22,
    level: 'intermediate',
    category: 'コード管理',
    services: ['Lambda', 'Lambda Layers'],
    usecase: '複数のLambda関数で使う共通ライブラリや依存パッケージをLayerとして一元管理し、各関数のデプロイパッケージを小さく保つ',
    roles: {
      'Lambda':        '必要なLayerを参照して実行。最大5つのLayerを積み重ね可能。コードは関数固有のロジックのみ',
      'Lambda Layers': '共通コード・ライブラリ・設定を圧縮してLayer ARNとして公開。各関数から共有参照する'
    },
    flow: 'Lambda実行 → 参照Layerを/opt以下にマウント → 関数コード+Layerの組み合わせで動作',
    why: 'pandasやNumPyなど大きなライブラリを全Lambda関数にバンドルすると各パッケージが肥大化してデプロイが遅くなる。Layerに切り出すと関数コードのみを差し替えてデプロイでき、開発効率とデプロイ速度が向上する。',
    tip: 'Lambda関数コードとLayer合計の展開後サイズ上限は250MB。Layerは最大5つまで。AWS提供のマネージドLayerや、公開Layer（AWSが公式に提供するSDK等）も活用できる。'
  },

  {
    id: 23,
    level: 'intermediate',
    category: 'パフォーマンス',
    services: ['Lambda（Provisioned Concurrency）', 'API Gateway'],
    usecase: 'コールドスタートによるレイテンシスパイクをゼロにして、常に一定のサブミリ秒〜数十ミリ秒レスポンスを保証するAPIを提供する',
    roles: {
      'Lambda（Provisioned Concurrency）': '指定した同時実行数分のLambdaインスタンスをウォームアップした状態で常時待機。init処理完了済みで即応',
      'API Gateway':                        'リクエストをウォームアップ済みLambdaインスタンスに振り分け。コールドスタートが発生しない'
    },
    flow: 'リクエスト → API Gateway → ウォームアップ済みLambdaインスタンス（即応、コールドスタートなし）',
    why: 'Provisioned ConcurrencyはLambdaのinit処理（コード読み込み・依存関係初期化）を事前に完了させておくため、コールドスタートの数百〜数千msのレイテンシが発生しない。レイテンシSLAが厳しいAPIに有効。',
    tip: 'Provisioned Concurrencyはウォームアップ中の時間に対しても課金が発生する（リクエスト処理とは別にプロビジョニング時間課金）。Application Auto ScalingでPC数を時間帯に応じて自動調整することでコストを最適化できる。'
  },

  {
    id: 24,
    level: 'intermediate',
    category: 'ストリーム処理',
    services: ['Lambda', 'DynamoDB Streams'],
    usecase: 'DynamoDBのデータ変更（INSERT/MODIFY/REMOVE）をリアルタイムに検知して、検索インデックス更新・キャッシュ無効化・監査ログ記録を行う',
    roles: {
      'Lambda':           'DynamoDB Streamsのシャードをポーリングして変更レコードをバッチ処理。変更前後の両イメージを参照可能',
      'DynamoDB Streams': 'テーブルの変更操作を時系列で24時間保持するストリーム。OLD_IMAGE/NEW_IMAGEを含む変更データを提供'
    },
    flow: 'DynamoDBデータ変更 → Streams（変更レコード保持24時間）→ Lambda（バッチポーリング）→ 検索インデックス/キャッシュ更新',
    why: 'アプリコードを変更せずにDynamoDBの書き込みをトリガーにした副作用処理を実装できる。Event Sourcing / CQRSパターンの実現や、ElasticsearchやRedisへのデータ同期に適している。',
    tip: 'DynamoDB StreamsのバッチサイズはデフォルトRETRIM_HORIZON or LATEST開始。バッチサイズ上限は10,000件だがShardあたりの並列度は1（BisectOnFunctionErrorで分割可能）。Streams自体の追加コストはなし。'
  },

  {
    id: 25,
    level: 'intermediate',
    category: 'ファンアウト',
    services: ['SNS', 'SQS', 'Lambda（ファンアウト）'],
    usecase: '1つのイベントを複数のコンシューマ（Lambda）が独立したペースで並行処理できるようにファンアウトし、コンシューマ間の相互影響をなくす',
    roles: {
      'SNS':              'イベントを発行するパブリッシャー。トピックへの1回の発行が全サブスクライバーへ伝播',
      'SQS':              'SNSのサブスクライバーとして各コンシューマ用のキューを個別に保持。各キューが独立したペースで処理',
      'Lambda（複数）':   '各SQSキューを独立してポーリング。1コンシューマの処理失敗が他のコンシューマに影響しない'
    },
    flow: 'イベント → SNSトピック（パブリッシュ）→ 複数のSQSキュー（各コンシューマ用）→ 各Lambdaが独立処理',
    why: 'SNS→Lambdaの直接ファンアウトではLambdaの失敗でメッセージが失われるが、間にSQSを挟むことでキューがメッセージを保持し各コンシューマのリトライを独立させられる。これをSNS-SQSファンアウトパターンと呼ぶ。',
    tip: 'SNSのサブスクライバーにSQSを設定する際はSQSのアクセスポリシーでSNSからのsqs:SendMessageを許可する必要がある。FIFOが必要な場合はSNS FIFO→SQS FIFOの組み合わせを使う。'
  },

  {
    id: 26,
    level: 'intermediate',
    category: '認証・認可',
    services: ['API Gateway', 'Lambda Authorizer'],
    usecase: 'JWTやカスタムトークン・APIキーなどCognitoに依存しない独自の認証ロジックでAPIアクセスを制御する',
    roles: {
      'API Gateway':      'リクエストのAuthorizationヘッダーを取り出しLambda Authorizerを呼び出す。結果のIAMポリシーでアクセス制御',
      'Lambda Authorizer': '独自の認証ロジックを実装（例：社内LDAPや外部IdP）。Allow/DenyのIAMポリシーをAPI Gatewayへ返す'
    },
    flow: 'クライアント（トークン付きリクエスト）→ API Gateway → Lambda Authorizer（独自認証）→ Allow/Deny判定 → バックエンドLambda',
    why: 'Cognitoで対応できない認証要件（社内SSOやレガシーIdPとの統合など）にも対応できる。Lambda Authorizerの結果はIAMポリシーとして返されるため、メソッドやリソース単位の細かいアクセス制御も可能。',
    tip: 'Lambda Authorizerのレスポンスはデフォルトで300秒キャッシュされる（TTL 0〜3600秒で設定可能）。キャッシュキーはトークン値になるため、同じトークンは再検証なしで高速に処理できる。'
  },

  {
    id: 27,
    level: 'intermediate',
    category: 'ストリーム処理',
    services: ['Lambda', 'Kinesis'],
    usecase: 'センサーデータや大量のクリックストリームをリアルタイムに複数シャードで並列処理してS3やDynamoDBに格納する',
    roles: {
      'Lambda':   '各Kinesisシャードに対して独立したコンシューマとして並列動作。バッチサイズ最大10,000レコードで処理',
      'Kinesis':  '大量のストリームデータを順序付きシャードに分散保持（デフォルト保持期間24時間〜最大365日）'
    },
    flow: 'プロデューサー → Kinesis（シャード分散）→ Lambda（シャードごとに並列バッチ処理）→ 集約ストレージ',
    why: 'Kinesisはシャードを増やすことでスループットを水平スケールでき、各シャードに対しLambdaが独立して並列処理する。SQSと異なりシャード内の順序が保証されるため、時系列データの処理に適している。',
    tip: 'Kinesisトリガーのデフォルトバッチサイズは100レコード（最大10,000）。シャードあたりデフォルト1並列（Enhanced Fan-outで最大10並列）。処理が失敗するとシャード全体がブロックされるため、BisectOnFunctionErrorの活用が重要。'
  },

  {
    id: 28,
    level: 'intermediate',
    category: 'ワークフロー',
    services: ['Step Functions（Express）', 'API Gateway'],
    usecase: 'APIリクエストに応じて複数ステップのワークフローを同期実行し、全ステップの完了後に1つのHTTPレスポンスを返す',
    roles: {
      'Step Functions（Express）': '最大5分間の同期ワークフローを実行。API Gatewayから直接StartSyncExecution APIを呼び出し可能',
      'API Gateway':               'Express WorkflowをHTTPエンドポイントとして公開。ワークフローの最終結果をそのままHTTPレスポンスに変換'
    },
    flow: 'クライアント → API Gateway（HTTP POST）→ Step Functions Express（同期実行・複数ステップ）→ 結果をHTTP 200で返却',
    why: 'ExpressワークフローはStartSyncExecutionで呼び出せるため、API Gatewayと組み合わせると複数Lambdaにまたがる処理を1回のAPIコールに見せかけられる。Standardと異なりリクエストごとの料金体系でコストを抑えやすい。',
    tip: 'Express WorkflowはStandardと異なり実行履歴がStep Functionsコンソールに保存されず、CloudWatch Logsのみに記録される。最大実行時間は5分（Standardは1年）。高頻度の短時間ワークフローに最適。'
  },

  {
    id: 29,
    level: 'intermediate',
    category: 'スケジュール実行',
    services: ['Lambda', 'EventBridge Scheduler'],
    usecase: 'タイムゾーン指定・ワンタイム実行・柔軟なcron式で、より細かい制御が必要な定期バッチ・リマインダー・ジョブを実行する',
    roles: {
      'Lambda':                '実行したいバッチ処理やタスクを実装。Schedulerから直接呼び出される',
      'EventBridge Scheduler': 'タイムゾーン対応・ワンタイム実行・フレキシブルタイムウィンドウ・失敗時DLQをサポートした専用スケジューラー'
    },
    flow: 'EventBridge Scheduler（指定時刻・タイムゾーン考慮）→ Lambda（処理実行）→ 完了またはDLQへ失敗記録',
    why: 'EventBridge SchedulerはEventBridgeルールの後継で、タイムゾーン指定（例：JST 9:00実行）・ワンタイムスケジュール・フレキシブルタイムウィンドウ（±N分のずらし実行）をネイティブにサポートする。',
    tip: 'EventBridge SchedulerはAPIで動的にスケジュールを作成・削除できるため、ユーザーごとのリマインダーや予約確認通知などの動的スケジュールに最適。EventBridgeルールは静的なルールのみのため、動的スケジュールにはSchedulerを選ぶ。'
  },

  {
    id: 30,
    level: 'intermediate',
    category: '設定管理',
    services: ['Lambda', 'Parameter Store（階層型）'],
    usecase: '/dev/db/password・/prod/db/passwordのような階層パスを使い、環境別・サービス別の設定値をコード変更なしで動的に切り替える',
    roles: {
      'Lambda':                    '環境変数（例：ENV=prod）とパスプレフィックス（例：/prod/）を組み合わせてParameter Storeから設定取得',
      'Parameter Store（階層型）': '/env/service/param形式で設定を階層管理。GetParametersByPathで一括取得が可能'
    },
    flow: 'Lambda起動 → ENV環境変数を読んでパスプレフィックス決定 → Parameter Store（GetParametersByPath）→ 環境別設定一括取得',
    why: '環境（dev/staging/prod）ごとに異なるLambda関数をデプロイせず、パスプレフィックスを切り替えるだけで設定が変わる。IAMポリシーで「devLambdaは/dev/*のみ参照可」という最小権限の原則も徹底しやすい。',
    tip: 'GetParametersByPathは最大10件ずつ返すためページネーションが必要。Lambda Power ToolsのParameters Layerを使うとキャッシュ付きの一括取得が簡単に実装できる。'
  },

  // ============================================================
  // ADVANCED（上級レベル）— 10問
  // ============================================================

  {
    id: 31,
    level: 'advanced',
    category: 'パフォーマンス最適化',
    services: ['Lambda SnapStart', 'API Gateway'],
    usecase: 'Java/Kotlin（Corretto）のLambda関数でコールドスタート時間を最大90%削減し、初回リクエストのレイテンシを通常Lambdaレベルに抑える',
    roles: {
      'Lambda SnapStart':  '関数デプロイ時にinit処理まで完了したスナップショット（MicroVM状態）を保存。新インスタンス起動時にスナップショットから高速復元',
      'API Gateway':       'SnapStartで高速起動するLambdaにリクエストを振り分け。コールドスタートによるタイムアウトリスクを大幅低減'
    },
    flow: 'デプロイ時 → SnapShotスナップショット作成（init完了状態を保存）\nリクエスト時 → スナップショットから数十ms以内に復元 → リクエスト処理',
    why: 'JavaのJVM起動・Spring Contextの初期化などで数秒かかるコールドスタートがSnapStartで劇的に改善される。Provisioned Concurrencyと異なり常時インスタンスを温存するコストが不要で、コールドスタート削減とコストのバランスが良い。',
    tip: 'SnapStartはJava 21（Corretto）ランタイムでサポート（Node.js/Pythonは対象外）。SnapStart有効化にはCRaC（Coordinated Restore at Checkpoint）対応コードが必要。スナップショット内に一時的な認証情報を持たないよう注意。'
  },

  {
    id: 32,
    level: 'advanced',
    category: 'コスト最適化',
    services: ['Lambda Power Tuning', 'Step Functions'],
    usecase: 'Lambda関数のメモリサイズを128MB〜10GBの範囲で自動ベンチマークし、コスト・速度のトレードオフで最適なメモリ設定を科学的に決定する',
    roles: {
      'Lambda Power Tuning': 'オープンソースのAWS Step Functionsステートマシン。複数メモリ設定で同一Lambdaを並列実行してコストと速度を測定',
      'Step Functions':      'Power TuningワークフローのオーケストレーターとしてMap状態で並列ベンチマーク実行・結果集計・可視化URLを生成'
    },
    flow: 'Power Tuning実行 → Step Functions（各メモリ設定で並列Lambda実行）→ コスト・時間データ収集 → 最適設定グラフを可視化URLで出力',
    why: 'Lambdaはメモリを増やすとCPU能力も比例して向上するため、メモリを増やすと実行時間が短くなりトータルコストが下がることがある。Power Tuningなしにメモリはデフォルトのままにするとコストを無駄にしている場合がある。',
    tip: 'Lambda Power TuningはAWS Serverless Application Repository（SAR）から1クリックでデプロイ可能。--visualizationUrlで結果をグラフ表示できる。Powertools for AWS Lambdaとは別のツール（OSS）。'
  },

  {
    id: 33,
    level: 'advanced',
    category: 'デプロイ',
    services: ['Lambda（Container Image）', 'ECR'],
    usecase: 'pip/npmで管理できない大型ライブラリ・カスタムバイナリ・特殊な依存関係をDockerコンテナイメージとしてLambdaにデプロイする',
    roles: {
      'Lambda（Container Image）': 'ZIPではなくOCIコンテナイメージを実行環境として使用。最大10GBのイメージまでサポート',
      'ECR':                       'コンテナイメージを格納するプライベートレジストリ。LambdaはECRから直接イメージをプル'
    },
    flow: 'Dockerfile作成 → docker build → ECRにpush → Lambdaからコンテナイメージ参照・実行',
    why: 'Lambda ZIPパッケージの250MB上限に収まらない大型ML推論ライブラリ（PyTorch・TensorFlowなど）もコンテナイメージなら10GBまで収容できる。本番環境とLambdaの実行環境を同じDockerfileで揃えられるという運用上のメリットもある。',
    tip: 'コンテナイメージはAWS提供のbase image（amazon/aws-lambda-python等）またはカスタムbase imageを使用できる。コールドスタートはZIPより若干長い傾向があるため、頻繁に呼ばれる関数ではProvisioned ConcurrencyやSnapStartの併用を検討。'
  },

  {
    id: 34,
    level: 'advanced',
    category: 'エッジ処理',
    services: ['Lambda@Edge', 'CloudFront'],
    usecase: 'CloudFrontのビューワーリクエスト・レスポンス・オリジンリクエスト・オリジンレスポンスの4フェーズでダイナミックな加工を行い、グローバルユーザーへの最適なコンテンツを提供する',
    roles: {
      'Lambda@Edge': '4つのCloudFrontイベント（Viewer Request/Response・Origin Request/Response）でコードを実行。世界200以上のエッジPOPで動作',
      'CloudFront':  'グローバルCDNとしてコンテンツをキャッシュ・配信。Lambda@Edgeの実行トリガーとなる4フェーズを管理'
    },
    flow: 'ユーザー → CloudFrontエッジ\n  → [Viewer Request] Lambda@Edge（A/Bテスト・地理的ルーティング）\n  → [Origin Request] Lambda@Edge（キャッシュキー操作）\n  → オリジン → [Origin Response] Lambda@Edge（ヘッダー付与）\n  → [Viewer Response] Lambda@Edge（レスポンス変換）→ ユーザー',
    why: 'Lambda@EdgeがエッジPOPで実行されるためオリジンへの往復を削減しつつリクエスト/レスポンスの動的加工が可能。地理的ルーティング・多言語対応・セキュリティヘッダー付与などをサーバーなしで世界規模に展開できる。',
    tip: 'Viewer側：最大実行時間5秒・メモリ128MB。Origin側：最大実行時間30秒・メモリ最大10GB。us-east-1リージョンにデプロイした関数をCloudFrontが各エッジに自動レプリケート。CloudFront Functions（< 1ms）との使い分けが重要。'
  },

  {
    id: 35,
    level: 'advanced',
    category: '生成AI',
    services: ['Lambda', 'Bedrock'],
    usecase: 'APIリクエストに応じてBedrockの基盤モデル（Claude・Llama等）をサーバーレスで呼び出し、生成AIを使ったテキスト生成・要約・分類機能をアプリに組み込む',
    roles: {
      'Lambda':   'Bedrock Runtime APIを呼び出してプロンプトを送信。レスポンスを整形してクライアントに返す',
      'Bedrock':  '複数の基盤モデル（Claude・Titan・Llama等）をAPIとして提供。モデルのインフラ管理不要でサーバーレスにAI機能を利用'
    },
    flow: 'クライアント → API Gateway → Lambda（プロンプト構築・Bedrock呼び出し）→ Bedrock（モデル推論）→ 結果返却',
    why: 'BedrockもLambdaも完全マネージドでスケーリング不要なため、GPU管理・モデルホスティングの複雑さなしに生成AI機能を実装できる。利用量に応じた従量課金でスモールスタートが可能。',
    tip: 'LambdaからBedrockを呼び出す場合、デフォルトのLambdaタイムアウト（3秒）はモデルの応答時間より短い場合がある。ストリーミングレスポンス（InvokeModelWithResponseStream）を使う場合はLambda Function URL（ストリーミング対応）を検討。'
  },

  {
    id: 36,
    level: 'advanced',
    category: 'スロットリング制御',
    services: ['Lambda（Reserved Concurrency）'],
    usecase: '特定の関数が他のLambda関数のアカウント同時実行枠を使い果たさないようキャップを設け、アカウント全体の安定性を保つ',
    roles: {
      'Lambda（Reserved Concurrency）': '関数ごとに最大同時実行数を予約（上限確保）または制限（スロットル）できる。0に設定すると関数を完全に停止可能'
    },
    flow: '大量リクエスト → Lambda（Reserved Concurrencyが上限に達するとThrottlingError）→ 呼び出し元でリトライ/SQSキューで吸収',
    why: 'AWSアカウントのデフォルト同時実行数上限は1,000（リージョンごと）。1つの関数がスパイクで全枠を使うと他の関数が実行できなくなる。Reserved Concurrencyでキャップを設けることで重要な関数の枠を守りアカウント全体を安定させる。',
    tip: 'Reserved Concurrencyを設定すると、設定値を超えた呼び出しは即座にThrottlingError（429）になる。SQSトリガー経由の関数にReserved Concurrencyを設定する場合、SQSのキュー深度が増大しないようバッチサイズとの組み合わせを検討する。'
  },

  {
    id: 37,
    level: 'advanced',
    category: '並列バッチ処理',
    services: ['Step Functions（Map state）', 'Lambda'],
    usecase: '数百〜数万件のアイテムリストを動的に並列分散処理し、Step Functionsの同時実行制御でLambdaを大規模にスケールさせる',
    roles: {
      'Step Functions（Map state）': 'アイテムリストを受け取りMaxConcurrencyで同時実行数を制御しながらLambdaを並列呼び出し。各反復の成否を追跡',
      'Lambda':                      '各アイテムの処理を担当する独立した関数。Map stateから各アイテムを受け取り処理して結果を返す'
    },
    flow: 'Step Functions起動（アイテムリスト入力）→ Map state（MaxConcurrency=N で並列）→ N個のLambda同時実行 → 全結果を集約',
    why: 'Map stateがアイテム数に応じてLambdaを動的にスケールさせるため、処理対象が100件でも10,000件でも同じワークフロー定義で対応できる。MaxConcurrencyで意図的に並列数を制限してDynamoDBやRDSへの負荷集中を防ぐことも可能。',
    tip: 'Step Functions Map stateはDistributed Map（大規模向け）とInline Map（小規模向け）の2種類がある。Distributed MapはS3から直接CSVや大量JSONを読み込んで最大10,000同時実行をサポートする。結果はS3に書き出す。'
  },

  {
    id: 38,
    level: 'advanced',
    category: 'イベント駆動ワークフロー',
    services: ['EventBridge', 'Step Functions', 'Lambda'],
    usecase: '複数のAWSサービスや外部システムから発生するイベントに応じて、複雑な条件分岐・並列処理・人間承認ステップを含むワークフローを自動化する',
    roles: {
      'EventBridge':    'イベントバスとしてAWSサービスや外部ソースからのイベントを受信し、ルールでStep Functionsをトリガー',
      'Step Functions': 'イベントを受けてビジネスプロセスをオーケストレーション。Wait for Callbackで人間承認や外部API完了を待機',
      'Lambda':         '各処理ステップ（データ変換・外部API呼び出し・通知送信など）を実装する独立した処理ユニット'
    },
    flow: 'AWSサービスイベント → EventBridge（ルール評価）→ Step Functions起動 → Lambda A → 承認待機（Wait for Callback）→ Lambda B → 完了',
    why: 'EventBridgeが多様なイベントソースとワークフローを疎結合に繋ぎ、Step Functionsが複雑な処理の状態管理を担い、Lambdaが各ステップの実装を持つという明確な責務分離が実現される。それぞれが独立してスケールできる。',
    tip: 'Step FunctionsのWait for Callback（.waitForTaskToken）パターンを使うと、外部承認システムからのコールバックを受け取るまでワークフローを一時停止できる（最大1年間待機可能）。この間は課金対象のアクティブ実行として扱われる。'
  },

  {
    id: 39,
    level: 'advanced',
    category: 'エラーハンドリング',
    services: ['Lambda', 'SQS（Report Batch Item Failures）'],
    usecase: 'SQSバッチ処理で一部のメッセージだけが失敗した場合に、成功したメッセージを再処理させずに失敗分だけを正確にリトライさせる',
    roles: {
      'Lambda':                            '処理に失敗したメッセージのmessageIdだけをbatchItemFailuresリストに含めてレスポンスを返す',
      'SQS（Report Batch Item Failures）': 'Lambdaのレスポンスに含まれるbatchItemFailuresを見て、失敗分のメッセージのみキューに戻す。成功分は削除'
    },
    flow: 'SQS（10件バッチ）→ Lambda（8件成功・2件失敗）→ batchItemFailures（2件のmessageId）を返却 → SQSが2件のみ再配信',
    why: 'Report Batch Item Failures以前は、バッチ内に1件でも失敗があるとバッチ全体がリトライされ、成功済みのメッセージが重複処理されていた。この機能により部分的な失敗を正確に扱え、べき等性の実装コストと重複処理リスクが減る。',
    tip: 'Report Batch Item Failuresを使うにはLambdaのイベントソースマッピングでFunctionResponseTypes: [ReportBatchItemFailures]の設定が必要。Lambdaが例外をスローすると全件失敗扱いになるため、必ずtry-catchで個別エラーをbatchItemFailuresリストに追加する実装が必要。'
  },

  {
    id: 40,
    level: 'advanced',
    category: 'ネットワーク・セキュリティ',
    services: ['Lambda', 'VPC', 'NAT Gateway'],
    usecase: 'LambdaをVPC内に配置してプライベートRDSやElastiCacheにアクセスしつつ、外部インターネットAPIへの送信元IPを固定化してホワイトリスト登録する',
    roles: {
      'Lambda':      'VPC内のプライベートサブネットに配置。VPC内リソース（RDS・ElastiCache等）にプライベートIPでアクセス',
      'VPC':         'Lambdaとプライベートリソースを同じネットワーク境界に置きセキュアに分離。セキュリティグループでアクセス制御',
      'NAT Gateway': 'プライベートサブネットのLambdaからインターネットへの送信を固定パブリックIPでNATする'
    },
    flow: 'Lambda（プライベートサブネット）→ VPC内リソース（RDS等）に直接アクセス\n                              → インターネットAPI呼び出し → NAT Gateway（固定EIP）→ 外部API',
    why: 'VPC外のLambdaはVPC内リソース（RDSなど）に直接アクセスできない。NAT Gatewayを追加することでプライベートサブネットのLambdaが固定パブリックIPからインターネットに出られ、送信元IP固定を要求するサードパーティAPIのホワイトリストに対応できる。',
    tip: 'VPC内Lambda配置はコールドスタートにHyperplane ENIの準備が追加される（現在はかなり改善済みだが数百ms遅延の可能性）。NAT Gatewayは高価（$0.045/時間＋データ転送料）。大量の外部API呼び出しにはNAT Gatewayのコストが無視できなくなる点に注意。'
  },

  // ============================================================
  // 追加問題（合計50問に向けた補足）
  // ============================================================

  {
    id: 41,
    level: 'beginner',
    category: 'Lambda基礎',
    services: ['Lambda', 'CloudWatch Events'],
    usecase: '毎日・毎時・毎分などの固定レート、またはcron式でLambdaをスケジュール実行して定期的な状態チェックやデータ同期を自動化する',
    roles: {
      'Lambda':           '定期実行したいロジックを保持。CloudWatch Eventsからトリガーされて実行',
      'CloudWatch Events': 'EventBridgeの旧称（現在はEventBridgeに統合）。rate(1 hour)やcron式でLambdaを定期起動'
    },
    flow: 'CloudWatch Eventsスケジュール → Lambda（定期処理）→ 結果をCloudWatch Logsに記録',
    why: 'rate(5 minutes)やcron(0 9 * * ? *)といった宣言的なルール1行でcronサーバーなしの定期実行が実現できる。スケジュールの変更はルール更新だけでコード変更不要。',
    tip: 'CloudWatch EventsはEventBridgeと同一サービス。現在はEventBridge Schedulerが後継で、より細かいタイムゾーン制御やワンタイム実行をサポートする。既存システムはCloudWatch Eventsルールも引き続き動作する。'
  },

  {
    id: 42,
    level: 'intermediate',
    category: 'セキュリティ',
    services: ['Lambda', 'WAF', 'API Gateway'],
    usecase: 'APIに対するSQLインジェクション・XSS・DDoSなどの攻撃をWAFでブロックし、悪意あるトラフィックをLambdaに到達させない',
    roles: {
      'Lambda':      'WAFとAPI Gatewayによって守られたバックエンドビジネスロジック。攻撃トラフィックはすでにブロック済み',
      'WAF':         'SQLインジェクション・XSS・IPレートリミットなどのルールで悪意あるリクエストをブロック',
      'API Gateway': 'WAFと統合されたHTTPエンドポイント。WAFがブロックしたリクエストはAPI Gatewayに到達しない'
    },
    flow: 'クライアント → WAF（攻撃パターン検査・ブロック）→ API Gateway（通過したリクエストのみ）→ Lambda',
    why: 'WAFがアプリケーション層の攻撃をLambdaの外で遮断することで、LambdaにSQLインジェクション対策などのフィルタリングコードを書く必要がなく、Lambdaへの不正呼び出しによるコスト増も防げる。',
    tip: 'AWS WAFはAPI Gateway・CloudFront・ALBと統合可能。マネージドルールグループ（AWSCoreRuleSet等）を使えばセキュリティの専門知識なしに主要な攻撃パターンをブロックできる。リクエストごとの追加コストが発生する。'
  },

  {
    id: 43,
    level: 'intermediate',
    category: 'データ処理',
    services: ['Lambda', 'S3', 'Athena'],
    usecase: 'S3に蓄積されたログやデータをLambdaで前処理・変換後に保存し、AthenaでサーバーレスなアドホックSQL分析を可能にする',
    roles: {
      'Lambda': 'S3イベントをトリガーに生データをParquet/CSV等に変換・パーティション分けしてS3に保存',
      'S3':     'ローデータと変換済みデータのストレージ。Athenaのデータレイクとして機能',
      'Athena': 'S3上のデータに対してサーバーレスSQLクエリを実行。インフラ管理不要・スキャンしたデータ量で課金'
    },
    flow: 'データ投入 → S3 → Lambda（変換・パーティション）→ S3（整形済みデータ）→ Athena（アドホックSQL分析）',
    why: 'Lambda+S3でETLパイプラインを作りAthenaで分析するパターンは、専用のデータウェアハウスをプロビジョニングせずにサーバーレスなデータ分析基盤を実現できる。Glueカタログと組み合わせるとメタデータ管理も自動化できる。',
    tip: 'AthenaはスキャンしたデータのGBあたり$5で課金。Parquet/ORC形式でデータを保存すると圧縮効率が高くスキャン量を削減できる。パーティション（年/月/日）を切ることでクエリが必要なデータのみスキャンされコストを大幅削減できる。'
  },

  {
    id: 44,
    level: 'advanced',
    category: 'マルチリージョン',
    services: ['Lambda', 'Route 53', 'DynamoDB Global Tables'],
    usecase: '複数リージョンにLambdaをデプロイし、Route 53のフェイルオーバールーティングと完全レプリケートされたDynamoDBでアクティブ-アクティブの高可用性サーバーレスAPIを実現する',
    roles: {
      'Lambda':                  '各リージョンに同一コードをデプロイ。ユーザーに最も近いリージョンで処理が実行される',
      'Route 53':                'レイテンシーベースまたはフェイルオーバールーティングで最適リージョンにトラフィックを誘導',
      'DynamoDB Global Tables':  '複数リージョン間でデータを自動的にマルチマスターレプリケーション。どのリージョンからも読み書き可能'
    },
    flow: 'クライアント → Route 53（最適リージョン選択）→ 最寄りのLambda → DynamoDB Global Table（マルチリージョンデータ同期）',
    why: 'Lambda・DynamoともにリージョナルなサービスだがGlobal TablesとRoute 53を組み合わせることで、1リージョン障害時も自動フェイルオーバーで継続稼働できる。管理するサーバーがない分インフラの冗長化が純粋にサービス設定で完結する。',
    tip: 'DynamoDB Global Tablesはリージョン間のレプリケーションにわずかな遅延（通常1秒未満）がある。同時書き込みによる競合はラストライター-ウィン方式で解決される。コンフリクトが許容できないユースケースでは追加の整合性制御が必要。'
  },

  {
    id: 45,
    level: 'advanced',
    category: 'サーキットブレーカー',
    services: ['Lambda', 'Step Functions', 'DynamoDB'],
    usecase: '外部APIの障害時にサーキットブレーカーパターンを実装し、障害伝播を防いで自動復旧まで待機・フォールバックレスポンスを返す',
    roles: {
      'Lambda':         '外部APIを呼び出す処理。DynamoDBのサーキット状態（OPEN/CLOSED/HALF_OPEN）を確認して動作を切り替え',
      'Step Functions': 'サーキットブレーカーの状態遷移ロジックを管理。Wait stateで冷却期間を実装し状態を自動遷移',
      'DynamoDB':       'サーキット状態（OPEN/CLOSED）・失敗カウント・最終失敗時刻を永続化して全Lambdaインスタンスで共有'
    },
    flow: '外部API呼び出し → Lambda（サーキット状態確認）→ OPEN時はフォールバック即返却 → CLOSED時は通常呼び出し → 失敗でカウントアップ → Step Functionsで状態遷移管理',
    why: 'Lambdaは複数インスタンスでスケールするためインメモリでのサーキット状態管理が不可能。DynamoDBで状態を共有することで全インスタンスが統一されたサーキット状態を参照でき、障害の外部APIへの連鎖的な負荷を防ぐ。',
    tip: 'DynamoDBのConditional WriteでCASオペレーション（Compare-And-Swap）を実装するとサーキット状態の競合更新を防げる。Lambda@Edgeにはstate共有ストレージとしてDynamoDB Global Tablesを使うパターンも有効。'
  },

  {
    id: 46,
    level: 'beginner',
    category: 'Webアプリケーション',
    services: ['Lambda', 'API Gateway', 'DynamoDB', 'S3', 'CloudFront'],
    usecase: 'フロントエンドの静的サイトホスティングからバックエンドAPI・データ永続化まで、フルスタックなサーバーレスWebアプリを構築する',
    roles: {
      'S3':          'HTML/CSS/JSなどの静的フロントエンドをホスティング',
      'CloudFront':  '静的サイトをグローバルCDN配信。カスタムドメイン・HTTPS対応',
      'API Gateway': 'フロントエンドからのAPIリクエストを受け付けるHTTPエンドポイント',
      'Lambda':      'APIのビジネスロジックを実行（CRUD操作・認証処理など）',
      'DynamoDB':    'アプリケーションデータを永続化するNoSQLデータベース'
    },
    flow: 'ユーザー → CloudFront（静的サイト）→ API Gateway → Lambda → DynamoDB（データ読み書き）',
    why: 'S3+CloudFront+API Gateway+Lambda+DynamoDBの組み合わせで、EC2・ELB・RDSなどのサーバーを一切持たないフルサーバーレスWebアプリが完成する。スケーリングもコスト管理もすべてAWSに委任できる。',
    tip: 'このパターンはAWS Well-Architected Frameworkのサーバーレスレンズで「サーバーレスWebアプリ」の標準アーキテクチャとして紹介されている。フロントエンドからのAPI呼び出しにはCORS設定がAPI Gatewayに必要。'
  },

  {
    id: 47,
    level: 'intermediate',
    category: '冪等性',
    services: ['Lambda', 'DynamoDB', 'SQS'],
    usecase: '重複配信されるSQSメッセージや重複リトライされるLambda呼び出しで、同じリクエストが何度来ても結果が1回だけ処理されることを保証する',
    roles: {
      'Lambda':   '処理前にDynamoDBで冪等性キー（messageIdなど）を条件付きPutItemで記録。キー存在時はスキップ',
      'DynamoDB': '冪等性キーのレコードを管理。TTL（例：24時間）で古いキーを自動削除してストレージを節約',
      'SQS':      'At-Least-Onceデリバリのため重複メッセージが届く可能性がある。べき等処理で重複を無害化'
    },
    flow: 'SQS重複メッセージ → Lambda → DynamoDB（冪等性キー確認）→ 未処理なら処理して記録 → 処理済みならスキップして正常終了',
    why: 'SQSの標準キューはAt-Least-Onceデリバリを保証しているため、重複メッセージは避けられない。DynamoDBのCondition ExpressionでCASを使って冪等性を担保することで、決済・在庫更新などの重複実行が致命的な処理を安全に実装できる。',
    tip: 'AWS Lambda Powertools for Python/TypeScriptのIdempotencyモジュールを使うと、DynamoDBを使った冪等性制御をデコレータ1行で実装できる。冪等性キーのTTLはSQSのmessageRetentionPeriodより長く設定する。'
  },

  {
    id: 48,
    level: 'advanced',
    category: 'CI/CDパイプライン',
    services: ['Lambda', 'CodePipeline', 'CodeBuild', 'SAM'],
    usecase: 'GitプッシュをトリガーにLambdaのビルド・テスト・段階的デプロイ（Canary/Linear）を自動化するサーバーレスCI/CDパイプラインを構築する',
    roles: {
      'Lambda':       'デプロイ対象のサーバーレスアプリケーション本体',
      'CodePipeline': 'ソースからデプロイまでのCI/CDパイプラインをオーケストレーション',
      'CodeBuild':    'ビルド・ユニットテスト・統合テストをマネージドな環境で実行',
      'SAM':          'Lambda・API Gateway・DynamoDBをコードで定義するIaC。Canary/Linearデプロイ設定を記述'
    },
    flow: 'git push → CodePipeline → CodeBuild（テスト）→ SAM deploy → Lambda（Canaryデプロイ10%→100%）',
    why: 'SAMのDeploymentPreference（Canary10Percent5Minutes等）でLambdaの段階的トラフィック切り替えが自動化される。異常検知時はCloudWatch AlarmがCodeDeployに通知してロールバックが発動し、本番障害のリスクを大幅低減できる。',
    tip: 'SAMのDeploymentPreferenceはAWS CodeDeployを内部で使用。Canary（一定%→100%の2段階）・Linear（均等に段階的）・AllAtOnce（一括）の3種類がある。フックLambda（BeforeTraffic/AfterTraffic）でデプロイ前後の自動テストも設定できる。'
  },

  {
    id: 49,
    level: 'advanced',
    category: 'オブザーバビリティ',
    services: ['Lambda', 'CloudWatch EMF', 'CloudWatch Dashboard'],
    usecase: '構造化ログにメトリクスを埋め込む（Embedded Metrics Format）ことで、カスタムメトリクスのPutMetricData API呼び出しコストなしにビジネスメトリクスをリアルタイムに収集・可視化する',
    roles: {
      'Lambda':             'CloudWatch EMF形式（特定のJSON構造）でログを出力。別途API呼び出しなしにメトリクスが自動抽出',
      'CloudWatch EMF':     'Lambda関数からのEMFログを解析してカスタムメトリクスに変換。PutMetricData不要で非同期に処理',
      'CloudWatch Dashboard': 'EMFから抽出されたカスタムメトリクスをリアルタイムグラフで可視化'
    },
    flow: 'Lambda（EMF形式JSON出力）→ CloudWatch Logs（ログ収集）→ EMF自動解析 → カスタムメトリクス → Dashboardで可視化',
    why: '従来のPutMetricData APIはLambdaの同期処理を止めてレイテンシを増加させ、メトリクス数に応じたAPIコストも発生する。EMFはログ出力（stdout）と同じパスでメトリクスを流すため、レイテンシゼロ・追加コストなしでカスタムメトリクスを実現できる。',
    tip: 'Lambda PowertoolsのMetrics Utilityを使うとEMF出力が簡単に実装できる。EMFはCloudWatch Logsの解析エンジンで自動処理されるため、メトリクスの反映は数秒程度の遅延がある。高頻度のメトリクスには1分解像度（StandardResolution）と1秒解像度（HighResolution）を選択できる。'
  },

  {
    id: 50,
    level: 'intermediate',
    category: 'リアルタイム通信',
    services: ['API Gateway（WebSocket）', 'Lambda', 'DynamoDB'],
    usecase: 'WebSocketを使ってクライアントとサーバー間の双方向リアルタイム通信を実現し、チャット・ライブ通知・リアルタイムダッシュボードを構築する',
    roles: {
      'API Gateway（WebSocket）': 'WebSocket接続を管理。接続ID発行・接続維持・メッセージルーティング・切断を担当',
      'Lambda':                   'onConnect・onMessage・onDisconnectの各ルートで接続ライフサイクルを処理',
      'DynamoDB':                 'アクティブなWebSocket接続IDと関連ユーザー情報を永続化。サーバーからのプッシュ通知に使用'
    },
    flow: 'クライアント → WebSocket接続確立 → API GatewayがconnectionId発行 → Lambda（onConnect・DynamoDBに保存）\n→ サーバーからの通知 → Lambda → API Gateway Management API（connectionIdへメッセージプッシュ）',
    why: 'HTTP APIはリクエスト-レスポンスモデルのため、サーバーからクライアントへのプッシュが困難。API Gateway WebSocket APIがコネクション状態を管理することで、LambdaがステートフルなWebSocket通信をステートレスに処理できる。',
    tip: 'WebSocket接続のデフォルトタイムアウトは10分（アイドル時）。接続IDへメッセージを送るにはAPI Gateway Management APIのPostToConnectionを呼び出す。Lambda URLのストリーミングレスポンスも類似の双方向通信に使えるが用途が異なる。'
  }

];

if (typeof module !== 'undefined') module.exports = { QUESTIONS };
