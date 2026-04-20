/**
 * AWS サーバーレス 判断力クイズ — 問題データ v2
 *
 * 目的: 「サービス名から正解が類推できる」問題を排除し、
 *       ユースケースの深い理解と設計判断力を問う4択形式。
 *       似たサービス・条件付き正解・アンチパターンを活用して
 *       「考えさせる」問題に特化。
 *
 * 作成者: Sekimoto Naoto
 * 作成日: 2026-04-20
 */

const QUESTIONS_V2 = [

  // ============================================================
  // カテゴリ1: イベント駆動の使い分け（SNS / SQS / EventBridge）
  // ============================================================
  {
    id: 'v2-01',
    level: 'intermediate',
    category: 'イベント駆動・設計判断',
    question: 'ECサイトで注文確定時に「在庫引当」「メール通知」「分析基盤への送信」を同時に行いたい。ただし、分析基盤は一時的にダウンしても注文処理に影響を与えてはならない。最適な構成は？',
    choices: [
      { id: 'A', text: 'SNS トピックに Publish し、3つの Lambda を直接サブスクライブする' },
      { id: 'B', text: 'SNS トピックに Publish し、各サブスクライバーの前に SQS キューを挟む（SNS → SQS → Lambda）' },
      { id: 'C', text: 'EventBridge にイベントを Put し、3つのルールでそれぞれ Lambda をターゲットにする' },
      { id: 'D', text: 'Step Functions で3つの Lambda を並列（Parallel）ステートで同時実行する' }
    ],
    correct: 'B',
    explanation: 'SNS → Lambda 直接の場合、Lambda がスロットリングされるとメッセージが失われるリスクがある。SQS をバッファとして挟むことで、分析基盤がダウンしていてもメッセージはキューに保持され、復旧後に処理できる。各キューが独立しているため、1つのシステムの障害が他に波及しない。',
    why_not: {
      'A': 'SNS → Lambda 直接はスロットリング時にメッセージ喪失のリスクがある。SNS のリトライポリシーに依存し、信頼性が不十分。',
      'C': 'EventBridge も有力な選択肢だが、ターゲットの Lambda が失敗した場合のリトライが DLQ 設定に依存し、SQS ほどのバッファリング能力はない。',
      'D': 'Step Functions は 1 つのワークフロー内で実行するため、分析基盤のタイムアウトが注文処理全体をブロックしてしまう。'
    },
    deep_insight: '「ファンアウト + 障害分離」が必要な場面では SNS + SQS の組み合わせが鉄板。SQS がバッファ兼リトライ機構として機能し、各消費者の速度差・障害を吸収する。'
  },
  {
    id: 'v2-02',
    level: 'intermediate',
    category: 'イベント駆動・設計判断',
    question: 'マイクロサービスAが発行する「ユーザー登録完了」イベントを、今後追加される未知のサービスからも購読できるようにしたい。サービスAは購読者の存在を一切知らなくてよい。最適なサービスは？',
    choices: [
      { id: 'A', text: 'SQS キューにメッセージを送り、各サービスがポーリングする' },
      { id: 'B', text: 'SNS トピックに Publish し、各サービスがサブスクリプションを追加する' },
      { id: 'C', text: 'EventBridge のカスタムイベントバスに Put し、各サービスがルールを追加する' },
      { id: 'D', text: 'Kinesis Data Streams にレコードを Put し、各サービスがコンシューマーとして接続する' }
    ],
    correct: 'C',
    explanation: 'EventBridge では、パブリッシャーはイベントバスに Put するだけで、誰が受け取るかを知る必要がない。新しいサービスは自分でルールを追加するだけで購読を開始でき、パブリッシャー側の変更は不要。これが最も疎結合な設計。',
    why_not: {
      'A': 'SQS は Point-to-Point で 1つのキューに1つのコンシューマーが基本。複数サービスがそれぞれ別キューを持つならファンアウト機構が別途必要。',
      'B': 'SNS も有力だが、サブスクリプション追加にはトピックの ARN を知る必要があり、中程度の結合が残る。また、サブスクリプションフィルタは EventBridge のパターンマッチングほど柔軟ではない。',
      'D': 'Kinesis はストリーミング用途に最適だが、シャード管理が必要でイベント駆動アーキテクチャの疎結合パターンとしてはオーバーエンジニアリング。'
    },
    deep_insight: '疎結合の度合い: SQS（P2P）< SNS（Pub/Sub・購読者を知る必要あり）< EventBridge（イベントバス・完全な疎結合）。「未来の消費者を想定する」なら EventBridge。'
  },
  {
    id: 'v2-03',
    level: 'advanced',
    category: 'イベント駆動・設計判断',
    question: '1秒あたり10万件のクリックストリームデータをリアルタイムに取り込み、5秒以内に集計結果をダッシュボードに反映したい。コストと運用負荷のバランスも重要。最適な構成は？',
    choices: [
      { id: 'A', text: 'SQS Standard キュー → Lambda（バッチサイズ10,000）→ DynamoDB に集計書き込み' },
      { id: 'B', text: 'Kinesis Data Streams → Lambda（Tumbling Window 5秒）→ DynamoDB に集計書き込み' },
      { id: 'C', text: 'Kinesis Data Firehose → S3 → Athena でクエリ' },
      { id: 'D', text: 'EventBridge → Step Functions → Lambda → DynamoDB' }
    ],
    correct: 'B',
    explanation: 'Kinesis Data Streams はシャード単位で秒間1MBの書き込みを処理でき、大量ストリームデータのリアルタイム取り込みに最適化されている。Lambda の Tumbling Window 機能を使えば、5秒ごとにシャード内のデータを集約して1回のLambda呼び出しで集計できる。',
    why_not: {
      'A': 'SQS は順序保証がなく（Standard）、Tumbling Window もサポートしない。バッチサイズ10,000でも集計のタイムウィンドウ制御ができず「5秒以内の反映」の保証が困難。',
      'C': 'Firehose → S3 → Athena はニアリアルタイム（最短60秒バッファ）であり、5秒以内の反映は不可能。分析・レポート向け。',
      'D': 'EventBridge は秒間10万件のスループットには不向き（ソフトリミットあり）。Step Functions はレイテンシが加算され、リアルタイム集計には過剰な構成。'
    },
    deep_insight: 'Kinesis の Tumbling Window は「ストリーム集計を Lambda で完結させる」機能。Window ごとに状態を保持してくれるため、外部ストアなしに集約計算が可能。SQS にはこの機能がない点が選定の分岐点。'
  },

  // ============================================================
  // カテゴリ2: Lambda の設計判断（同時実行・タイムアウト・コールドスタート）
  // ============================================================
  {
    id: 'v2-04',
    level: 'intermediate',
    category: 'Lambda 設計判断',
    question: 'SQS トリガーの Lambda 関数のタイムアウトを60秒に設定した。SQS キューの visibility timeout はいくつに設定すべきか？',
    choices: [
      { id: 'A', text: '60秒（Lambda と同じ）' },
      { id: 'B', text: '120秒（Lambda の2倍）' },
      { id: 'C', text: '360秒（Lambda の6倍）' },
      { id: 'D', text: '900秒（SQS の最大値）' }
    ],
    correct: 'C',
    explanation: 'AWS公式ドキュメントでは「visibility timeout は Lambda のタイムアウトの少なくとも6倍に設定する」ことを推奨している。これは、Lambda がスロットリングされた場合に再試行の余裕を持たせるため。6倍未満だと、処理中にメッセージが再表示されて二重処理が発生するリスクがある。',
    why_not: {
      'A': 'Lambda と同じ60秒では、Lambda がタイムアウトした瞬間にメッセージが再表示される。処理中のスロットリングリトライ余地がゼロ。',
      'B': '2倍では公式推奨を下回る。Lambda がスロットリングを受けた場合のリトライ余地が不足する。',
      'D': '最大値にすれば安全だが、正常なリトライも遅くなる。実際に処理に失敗したメッセージが900秒間再処理されず、障害復旧が遅延する。'
    },
    deep_insight: '「6倍ルール」は Lambda がスロットリングされた場合のバッチ処理リトライを想定している。Lambda は成功するまでバッチを内部的に再試行するが、その間 visibility timeout が切れるとメッセージが二重に見える。'
  },
  {
    id: 'v2-05',
    level: 'advanced',
    category: 'Lambda 設計判断',
    question: 'API Gateway + Lambda で提供している決済APIが、特定時間帯に同時実行数がアカウント上限（1,000）に近づき、他のLambda関数まで影響を受けている。決済APIの安定性を確保しつつ、他の関数への影響を防ぐには？',
    choices: [
      { id: 'A', text: '決済 Lambda に Provisioned Concurrency を500に設定する' },
      { id: 'B', text: '決済 Lambda に Reserved Concurrency を500に設定する' },
      { id: 'C', text: 'アカウントの同時実行上限の引き上げをリクエストする' },
      { id: 'D', text: '他の重要度の低い Lambda に Reserved Concurrency を低く設定して決済APIの帯域を確保する' }
    ],
    correct: 'B',
    explanation: 'Reserved Concurrency は「この関数に最大500を確保し、かつ500を超えない」という仕切り。これにより、(1)決済APIは最大500の専用枠が保証され、(2)残り500は他の関数が使えるため相互影響を防げる。Provisioned Concurrency はコールドスタート排除であり、上限制御とは別の概念。',
    why_not: {
      'A': 'Provisioned Concurrency はコールドスタート排除のための機能で、アカウント上限問題を解決しない。500のウォーム環境を用意しても、それ以上のリクエストが来れば通常のスケーリング（＝上限問題）が再発する。',
      'C': '上限引き上げは短期的な対策にはなるが、根本的な「関数間の干渉」は解決しない。他の関数が暴走すれば再び同じ問題が起きる。',
      'D': '他の関数を制限するアプローチは管理が煩雑。関数が増えるたびに設定を見直す必要があり、決済APIの「保証」にはならない。'
    },
    deep_insight: 'Reserved Concurrency は「上限」であり「下限保証」でもある。設定した関数は確実にその枠を使え、他の関数はその枠に侵入できない。Provisioned Concurrency（ウォーム保持）と混同しやすいが、目的が全く異なる。'
  },
  {
    id: 'v2-06',
    level: 'intermediate',
    category: 'Lambda 設計判断',
    question: 'Java で書かれた Lambda 関数のコールドスタートが3秒かかっている。この関数は1日に数百回しか呼ばれない社内向けAPIのバックエンド。最適な対策は？',
    choices: [
      { id: 'A', text: 'Provisioned Concurrency を1に設定して常にウォームに保つ' },
      { id: 'B', text: 'Lambda SnapStart を有効にする' },
      { id: 'C', text: 'EventBridge Scheduler で5分ごとにウォームアップ用リクエストを送る' },
      { id: 'D', text: 'Python にランタイムを変更して根本解決する' }
    ],
    correct: 'B',
    explanation: 'SnapStart は Java ランタイム向けに初期化済みスナップショットからの起動を提供し、コールドスタートを最大10倍高速化する。追加コストなし（通常のLambda料金のみ）で、呼び出し頻度が低い関数に最適。',
    why_not: {
      'A': 'Provisioned Concurrency は24時間365日ウォーム環境を維持するため、1日数百回の呼び出しにはコスト過剰。月額で数十ドルが常に発生する。',
      'C': '5分ごとのウォームアップは「技術的ハック」であり、EventBridge の呼び出しコストとLambdaの実行コストが継続的にかかる。また確実にウォーム状態を保証するものではない。',
      'D': 'ランタイム変更はコード全体の書き直しが必要で、既存資産を無駄にする。SnapStart で追加コストなく解決できるなら不要。'
    },
    deep_insight: 'コスト感覚が重要。Provisioned Concurrency は「常にお金がかかる」、SnapStart は「追加コストなしでコールドスタート改善」。呼び出し頻度が低いほど SnapStart の費用対効果が高い。'
  },

  // ============================================================
  // カテゴリ3: DynamoDB 設計判断
  // ============================================================
  {
    id: 'v2-07',
    level: 'intermediate',
    category: 'DynamoDB 設計判断',
    question: 'ECサイトの注文テーブルで「ユーザーIDで注文一覧」「注文日でソート」に加え、後から「商品IDで注文を検索」するアクセスパターンが追加された。どの機能を使うべきか？',
    choices: [
      { id: 'A', text: 'LSI（ローカルセカンダリインデックス）を追加する' },
      { id: 'B', text: 'GSI（グローバルセカンダリインデックス）を追加する' },
      { id: 'C', text: 'Scan にフィルタ式を付けて商品IDで絞り込む' },
      { id: 'D', text: '商品ID用の別テーブルを作成し、DynamoDB Streams で同期する' }
    ],
    correct: 'B',
    explanation: 'GSI は異なるパーティションキーでインデックスを作成でき、テーブル作成後でも追加可能。商品IDをGSIのパーティションキーに設定すれば、商品ごとの注文検索が効率的に行える。',
    why_not: {
      'A': 'LSI はテーブル作成時にしか定義できない。後から追加されたアクセスパターンには対応不可。また、LSI は同じパーティションキーの別ソートキーであり、商品ID（別のパーティションキー）での検索には使えない。',
      'C': 'Scan はテーブル全体を読み取るため、データ量が増えるとコスト・レイテンシが爆発する。読み取りキャパシティも大量消費するアンチパターン。',
      'D': '別テーブル + Streams での同期は実現可能だが、GSI で簡単に解決できる問題に対してオーバーエンジニアリング。運用・デバッグコストも増大する。'
    },
    deep_insight: 'GSI vs LSI の決定的な違い: (1) GSI は後から追加可能、LSI はテーブル作成時のみ。(2) GSI は別パーティションキーが使える、LSI は同じPKの別SKのみ。「後から」「別の切り口」ならGSI一択。'
  },
  {
    id: 'v2-08',
    level: 'advanced',
    category: 'DynamoDB 設計判断',
    question: 'DynamoDB テーブルで「セールイベント開始（毎月1日0:00）に書き込みが通常の50倍に急増する」パターンがある。Provisioned Capacity + Auto Scaling を使っているが、イベント開始直後にスロットリングが発生する。原因と対策は？',
    choices: [
      { id: 'A', text: 'Auto Scaling のスケールアップが間に合わないため、イベント前にWCUを手動で引き上げておく' },
      { id: 'B', text: 'Auto Scaling のスケールアップが間に合わないため、オンデマンドキャパシティモードに変更する' },
      { id: 'C', text: 'パーティションが過去のトラフィックに基づいて最適化されているため、Write Sharding でパーティションを分散させる' },
      { id: 'D', text: 'DynamoDB のバーストキャパシティが枯渇しているため、テーブルを分割して負荷を分散する' }
    ],
    correct: 'A',
    explanation: 'Auto Scaling は CloudWatch メトリクスに基づいてスケールするため、急激なスパイクには数分の遅延が生じる。予測可能なスパイク（毎月1日）には、事前にスケジュールされたスケーリング（Application Auto Scaling のスケジュールドアクション）またはWCU手動引き上げが最も確実。',
    why_not: {
      'B': 'オンデマンドも万能ではない。オンデマンドは「前回ピークの2倍」まで即座にスケールするが、50倍のような極端なスパイクでは初回に追いつかない可能性がある。また、安定ワークロードではProvisioned より単価が高くコスト増。',
      'C': 'Write Sharding は「特定のパーティションキーにアクセスが集中する」ホットパーティション問題の対策。今回は全体の書き込み量が急増する問題なので、シャーディングでは解決しない。',
      'D': 'バーストキャパシティは5分間のクレジットで小さなスパイクを吸収するものであり、50倍の持続的スパイクには対応できない。テーブル分割もDynamoDBの設計としては非推奨。'
    },
    deep_insight: 'Auto Scaling は「緩やかな変動」向け。予測可能な急激スパイクには「事前スケーリング」が正攻法。Application Auto Scaling のスケジュールドアクションで、イベント前にWCUを引き上げ、イベント後に戻すパターンが実践的。'
  },
  {
    id: 'v2-09',
    level: 'intermediate',
    category: 'DynamoDB 設計判断',
    question: 'DynamoDB に保存しているセッションデータ（TTL 30分）のレイテンシをマイクロ秒レベルに改善したい。ただし「常に最新のセッション情報」が必要。どの方法が適切か？',
    choices: [
      { id: 'A', text: 'DAX（DynamoDB Accelerator）を導入する' },
      { id: 'B', text: 'ElastiCache Redis をアプリケーション層でキャッシュとして導入する' },
      { id: 'C', text: 'DynamoDB の Strong Consistent Read を使う' },
      { id: 'D', text: 'Global Tables で最寄りリージョンから読み取る' }
    ],
    correct: 'B',
    explanation: 'DAX は結果整合性のある読み取りのみキャッシュする。「常に最新のセッション情報」が必要な場合、DAX のキャッシュが古い値を返すリスクがある。ElastiCache Redis をアプリ層で管理すれば、セッション更新時にキャッシュも即座に更新（Write-Through/Invalidation）でき、整合性とレイテンシを両立できる。',
    why_not: {
      'A': 'DAX は結果整合性の読み取りをキャッシュする。Strong Consistent Read は DAX をバイパスするため、DAX を使いつつ最新データを保証することは基本的にできない。キャッシュTTL内は古いデータが返る。',
      'C': 'Strong Consistent Read は最新データを保証するが、レイテンシは通常のDynamoDB（数ミリ秒）のまま。マイクロ秒レベルの改善にはならない。',
      'D': 'Global Tables は地理的レイテンシの改善であり、読み取りレイテンシのオーダーはミリ秒のまま。マイクロ秒には到達しない。また結果整合性。'
    },
    deep_insight: 'DAX の落とし穴: 強整合性が必要な読み取りはDAXをバイパスするため、DAXの恩恵を受けられない。「高速 + 最新」が必要なら、アプリ層で書き込み時にキャッシュを同期更新するElastiCacheパターンが適切。'
  },

  // ============================================================
  // カテゴリ4: 非同期・失敗ハンドリング
  // ============================================================
  {
    id: 'v2-10',
    level: 'intermediate',
    category: '非同期・失敗ハンドリング',
    question: 'SQS + Lambda のバッチ処理（バッチサイズ10）で、10件中2件だけ処理に失敗した。デフォルト設定のまま放置するとどうなるか？',
    choices: [
      { id: 'A', text: '失敗した2件だけが SQS に戻り、再処理される' },
      { id: 'B', text: '10件すべてが SQS に戻り、成功した8件も再処理される' },
      { id: 'C', text: '失敗した2件が即座にDLQに移動する' },
      { id: 'D', text: 'Lambda がエラーをスローし、バッチ全体が破棄される' }
    ],
    correct: 'B',
    explanation: 'デフォルトでは、バッチ内で1件でもエラーが発生すると Lambda はバッチ全体を失敗として報告する。その結果、10件すべてのメッセージが visibility timeout 後に SQS に再表示され、成功済みの8件も再処理される。これが「Report Batch Item Failures」が必要な理由。',
    why_not: {
      'A': 'これは Report Batch Item Failures を有効にした場合の動作。デフォルトでは部分的な成功報告はできない。',
      'C': 'DLQ への移動は maxReceiveCount を超えた場合にのみ発生する。1回の失敗で即座にDLQには行かない。',
      'D': 'メッセージは破棄されない。SQS は visibility timeout 後にメッセージを再表示し、消費者が再処理を試みる。'
    },
    deep_insight: 'バッチ処理の落とし穴: デフォルトだと「1件の毒メッセージが全体を巻き込んで無限ループ」に陥りうる。Report Batch Item Failures の設定は SQS + Lambda 構成では必須と考えてよい。'
  },
  {
    id: 'v2-11',
    level: 'advanced',
    category: '非同期・失敗ハンドリング',
    question: 'Lambda 関数を非同期呼び出しで実行し、失敗時に情報を保存したい。DLQ と Lambda Destinations のどちらを使うべきか？成功時のイベント転送も行いたい。',
    choices: [
      { id: 'A', text: 'DLQ — 失敗イベントのペイロード全体が保存されるため情報量が多い' },
      { id: 'B', text: 'Lambda Destinations — 成功・失敗の両方に対応でき、実行コンテキストとレスポンスペイロードが含まれる' },
      { id: 'C', text: 'DLQ — 成功時の転送にも対応している' },
      { id: 'D', text: 'どちらでも同じ。両方とも成功・失敗の振り分けが可能' }
    ],
    correct: 'B',
    explanation: 'Lambda Destinations は成功（onSuccess）と失敗（onFailure）の両方に対応し、転送されるペイロードには実行コンテキスト・リクエスト・レスポンス・エラー情報が含まれる。DLQ は失敗時のみで、元のイベントペイロードのみが保存される（実行結果は含まれない）。',
    why_not: {
      'A': 'DLQ は元のイベントペイロードのみを保存する。Lambda の実行結果やエラーメッセージは含まれない。Destinations の方が情報量が多い。',
      'C': 'DLQ は失敗時のみの機能。成功時の転送には対応していない。',
      'D': '両者は機能が異なる。DLQ は失敗のみ・元イベントのみ。Destinations は成功/失敗両方・実行コンテキスト込み。'
    },
    deep_insight: 'Destinations は DLQ の上位互換と考えてよい。「失敗時だけでなく成功時も」「元イベントだけでなく実行結果も」必要なら Destinations を選ぶ。ただし Destinations は非同期呼び出し専用で、SQS トリガー等には使えない点に注意。'
  },
  {
    id: 'v2-12',
    level: 'advanced',
    category: '非同期・失敗ハンドリング',
    question: 'API Gateway 経由のリクエストで、処理に5分かかるレポート生成を実行したい。ユーザーには即座にレスポンスを返し、完了後に通知したい。最適な構成は？',
    choices: [
      { id: 'A', text: 'API Gateway → Lambda（タイムアウト15分に設定）で同期的に待つ' },
      { id: 'B', text: 'API Gateway → SQS → Lambda（非同期処理）→ SNS で完了通知' },
      { id: 'C', text: 'API Gateway → Step Functions（Express Workflow）→ Lambda' },
      { id: 'D', text: 'API Gateway → Lambda → Step Functions（Standard Workflow）→ Lambda → SNS' }
    ],
    correct: 'D',
    explanation: 'API Gateway のタイムアウト上限は29秒のため、5分の処理は同期では不可能。フロント Lambda が Step Functions を非同期で起動して即座に 202 Accepted を返し、Standard Workflow が5分の処理を実行後に SNS で通知する構成が最適。',
    why_not: {
      'A': 'API Gateway のタイムアウト上限は29秒。Lambda を15分に設定しても、API Gateway が29秒でクライアントにタイムアウトエラーを返してしまう。',
      'B': 'SQS + Lambda の構成も可能だが、Step Functions を使う方が処理の状態管理・エラーハンドリング・リトライが宣言的に定義でき、5分の長時間処理の運用に適している。',
      'C': 'Express Workflow の最大実行時間は5分だが、同期呼び出しの場合 API Gateway の29秒制限に引っかかる。非同期で起動するなら Standard Workflow の方が適切（最大1年実行可能）。'
    },
    deep_insight: '「API Gateway の29秒の壁」は頻出の設計制約。長時間処理には「受付 → 即レスポンス → 非同期実行 → 完了通知」の非同期パターンが鉄則。Step Functions Standard は状態追跡・リトライ・タイムアウト管理を宣言的に行える。'
  },

  // ============================================================
  // カテゴリ5: コスト・パフォーマンス最適化
  // ============================================================
  {
    id: 'v2-13',
    level: 'intermediate',
    category: 'コスト・パフォーマンス最適化',
    question: 'Lambda 関数のメモリを128MBから1024MBに増やしたら、実行時間が10秒から1.5秒に短縮された。コスト（GB-秒）はどう変化するか？',
    choices: [
      { id: 'A', text: 'メモリ8倍なのでコストは約8倍に増加する' },
      { id: 'B', text: '実行時間短縮により、コストはほぼ同じか若干安くなる' },
      { id: 'C', text: 'メモリ課金は固定なので実行時間短縮分だけ安くなる' },
      { id: 'D', text: 'GB-秒 = メモリ × 時間なので、計算しないとわからない' }
    ],
    correct: 'B',
    explanation: 'GB-秒 = メモリ(GB) × 実行時間(秒)。128MB×10秒 = 1.28 GB-秒。1024MB×1.5秒 = 1.536 GB-秒。この例ではほぼ同等（約20%増）だが、実行時間の短縮がユーザー体験を大幅に改善する。多くのケースでメモリ増→時間短縮でコストが下がる「逆転現象」も起きる。',
    why_not: {
      'A': '単純にメモリ8倍≠コスト8倍。実行時間が大幅に短縮されるため、GB-秒の計算では相殺される。',
      'C': 'Lambda はメモリ固定課金ではない。GB-秒（メモリ量×実行時間）で課金されるため、両方の変数が影響する。',
      'D': '実際に計算できる。128MB×10秒 = 1.28、1024MB×1.5秒 = 1.536。「計算しないとわからない」は思考停止であり、具体的に計算すれば「ほぼ同等」と判断できる。'
    },
    deep_insight: 'Lambda ではメモリに連動してCPUとネットワークも増加するため、「メモリ増 = コスト増」とは限らない。Power Tuning ツールで最適点を見つけることが重要。CPU バウンドな処理ほどメモリ増の恩恵が大きい。'
  },
  {
    id: 'v2-14',
    level: 'intermediate',
    category: 'コスト・パフォーマンス最適化',
    question: 'DynamoDB のテーブルが平日昼間は安定して1,000 WCU消費し、夜間・休日はほぼゼロ。最もコスト効率の良いキャパシティ設定は？',
    choices: [
      { id: 'A', text: 'オンデマンドキャパシティモード' },
      { id: 'B', text: 'Provisioned 1,000 WCU（固定）' },
      { id: 'C', text: 'Provisioned + Auto Scaling（ターゲット使用率70%、最小100、最大1,200）' },
      { id: 'D', text: 'Provisioned 1,000 WCU + Reserved Capacity（1年予約）' }
    ],
    correct: 'C',
    explanation: 'トラフィックパターンが予測可能で昼夜差が大きい場合、Auto Scaling が最適。夜間は最小100まで縮退してコストを節約し、昼間は1,000+に自動拡張する。オンデマンドは単価が高く安定ワークロードには不利。固定Provisionedは夜間に無駄が生じる。',
    why_not: {
      'A': 'オンデマンドの WCU 単価は Provisioned の約5〜7倍。安定したトラフィックパターンではコスト過剰。予測不可能なスパイクがない限り選ぶ理由がない。',
      'B': '夜間・休日にも1,000 WCU を払い続けるため、使用率0の時間帯のコストが完全に無駄になる。',
      'D': 'Reserved Capacity は長期コミットで割引を受けるが、夜間のキャパシティ余剰は解消されない。Auto Scaling の方が柔軟でコスト効率が高い。'
    },
    deep_insight: 'DynamoDB のコスト最適化の思考順序: (1)トラフィックパターンを把握 → (2)予測可能ならProvisioned + Auto Scaling → (3)予測不可能ならオンデマンド → (4)安定部分が大きければReserved Capacityを追加検討。'
  },
  {
    id: 'v2-15',
    level: 'advanced',
    category: 'コスト・パフォーマンス最適化',
    question: 'S3 に保存したログデータ（1日10GB、合計3TB）を Athena で月に数回クエリしている。クエリコストが高い。最も効果的なコスト削減策は？',
    choices: [
      { id: 'A', text: 'S3 Intelligent-Tiering に変更してストレージコストを下げる' },
      { id: 'B', text: 'データを Parquet 形式に変換し、日付でパーティショニングする' },
      { id: 'C', text: 'Athena の CTAS でクエリ結果をキャッシュテーブルに保存する' },
      { id: 'D', text: 'Redshift Serverless に移行してクエリパフォーマンスを上げる' }
    ],
    correct: 'B',
    explanation: 'Athena はスキャンしたデータ量に課金される（$5/TB）。Parquet（列指向フォーマット）に変換すると必要な列だけスキャンされ、さらにパーティショニングで不要な日付のデータを完全にスキップできる。これらの組み合わせでスキャン量を90%以上削減可能。',
    why_not: {
      'A': 'S3 Intelligent-Tiering はストレージ料金の最適化であり、Athena のクエリコスト（スキャン量課金）には一切影響しない。問題の根本が異なる。',
      'C': 'CTAS は1回のクエリ結果を保存するだけで、元データの構造問題は解決しない。毎回異なるクエリを投げるならキャッシュの効果は限定的。',
      'D': 'Redshift Serverless はクエリ性能は高いがコスト構造が異なる（RPU時間課金）。月に数回のクエリなら Athena + Parquet の方がはるかに安価。'
    },
    deep_insight: 'Athena のコスト公式: スキャン量(TB) × $5。削減の鍵は「スキャン量を減らす」こと。(1) Parquet で列指向 → 不要列スキップ。(2) パーティション → 不要行スキップ。(3) 圧縮 → 物理データ量削減。この3つで10〜100倍のコスト削減が可能。'
  },

  // ============================================================
  // カテゴリ6: アーキテクチャ判断（複合問題）
  // ============================================================
  {
    id: 'v2-16',
    level: 'advanced',
    category: 'アーキテクチャ判断',
    question: 'Lambda から RDS MySQL に接続するシステムで、Lambda の同時実行が300に達すると RDS の max_connections（150）を超えてエラーが頻発する。RDS Proxy を導入したが、特定のクエリでコネクションピンニングが発生し Multiplexing が効かない。原因として最も可能性が高いのは？',
    choices: [
      { id: 'A', text: 'Lambda 関数内で SET ステートメントや一時テーブルを使っている' },
      { id: 'B', text: 'RDS Proxy の接続プールサイズが小さすぎる' },
      { id: 'C', text: 'Lambda の VPC 設定でセキュリティグループが正しくない' },
      { id: 'D', text: 'RDS のパラメータグループで max_connections を引き上げていない' }
    ],
    correct: 'A',
    explanation: 'RDS Proxy のコネクションピンニングは、セッション固有の状態（SET変数、一時テーブル、PREPARE文、BEGIN〜COMMITのトランザクション中など）が使われると発生する。ピンニング中はそのコネクションが他のLambdaと共有できなくなり、Multiplexing の効果が失われる。',
    why_not: {
      'B': 'RDS Proxy のプールサイズはRDSの max_connections に連動して自動調整される。手動設定ではない。ピンニングはプールサイズの問題ではなくSQLの書き方の問題。',
      'C': 'セキュリティグループの問題なら接続自体ができない。接続はできているがMultiplexingが効かない状況とは無関係。',
      'D': 'max_connections を上げても、Proxy がピンニングされていれば結局コネクションは共有されない。根本原因はSQLのセッション状態依存。'
    },
    deep_insight: 'RDS Proxy 導入時の最大の落とし穴がピンニング。SET character_set_results、一時テーブル、PREPARE、ユーザー定義変数などがあるとセッションが固定される。Proxy 導入前にアプリのSQL を棚卸しし、セッション状態に依存しないように書き換えることが前提条件。'
  },
  {
    id: 'v2-17',
    level: 'advanced',
    category: 'アーキテクチャ判断',
    question: 'マイクロサービス間で「注文確定 → 在庫引当 → 決済 → 配送手配」を実装する。途中で失敗した場合は完了済みステップを元に戻す必要がある。最適なパターンは？',
    choices: [
      { id: 'A', text: '2フェーズコミット（2PC）で全サービスをアトミックに処理する' },
      { id: 'B', text: 'Step Functions で Saga パターンを実装し、失敗時に補償トランザクションを実行する' },
      { id: 'C', text: 'SQS FIFO キューで順序保証しながら各サービスを呼び出す' },
      { id: 'D', text: 'DynamoDB Transactions で全操作をアトミックに実行する' }
    ],
    correct: 'B',
    explanation: 'マイクロサービス間のトランザクションには Saga パターンが適している。Step Functions の各ステップで処理を実行し、失敗時は Catch で補償Lambda（在庫戻し・決済キャンセルなど）を実行する。状態管理・リトライ・タイムアウトが宣言的に定義できる。',
    why_not: {
      'A': '2PC は分散システムでは実用的でない。各マイクロサービスが異なるDBを持つ場合、全参加者のロック取得は性能問題とデッドロックリスクを招く。AWS のサーバーレスサービスは2PCをサポートしていない。',
      'C': 'SQS FIFO は順序保証するが、「途中で失敗したら前のステップを元に戻す」機能はない。キューはメッセージを一方向に流すだけで、ロールバックの概念がない。',
      'D': 'DynamoDB Transactions は単一DynamoDB内の複数アイテムをアトミックにする機能。異なるマイクロサービス・異なるデータストアをまたぐトランザクションには使えない。'
    },
    deep_insight: 'サーバーレスでの分散トランザクション = Saga パターン。「前に進む or 補償して戻る」を各ステップで定義する。Step Functions はこのパターンを実装するために設計されたサービスと言ってよい。'
  },
  {
    id: 'v2-18',
    level: 'intermediate',
    category: 'アーキテクチャ判断',
    question: 'CloudFront + S3 で配信中のSPAで、ユーザーのロケーション（国）に応じて異なるコンテンツを返したい。オリジンのS3は変更したくない。最適な方法は？',
    choices: [
      { id: 'A', text: 'CloudFront の Geo Restriction（地理的制限）機能を使う' },
      { id: 'B', text: 'Lambda@Edge の Viewer Request で CloudFront-Viewer-Country ヘッダーを見てオリジンパスを書き換える' },
      { id: 'C', text: 'CloudFront Functions の Viewer Request でリダイレクトレスポンスを返す' },
      { id: 'D', text: 'Route 53 の Geolocation Routing で国別に異なる CloudFront ディストリビューションに振り分ける' }
    ],
    correct: 'B',
    explanation: 'Lambda@Edge の Viewer Request イベントで CloudFront-Viewer-Country ヘッダーを参照し、リクエスト URI を書き換えることで、同じ S3 バケット内の国別ディレクトリから異なるコンテンツを返せる。S3 の構造変更不要で、エッジで低レイテンシに処理される。',
    why_not: {
      'A': 'Geo Restriction は特定国からのアクセスを「許可/拒否」する機能であり、国別に異なるコンテンツを返す機能ではない。',
      'C': 'CloudFront Functions はリダイレクト（302）を返せるが、ユーザーにとって余分なラウンドトリップが発生しレイテンシが増加する。パス書き換えの方がシームレス。',
      'D': '国別に別ディストリビューションを作成するのは管理が煩雑。キャッシュも分散され効率が悪い。1つのディストリビューション内でLambda@Edgeで処理する方がシンプル。'
    },
    deep_insight: 'Lambda@Edge vs CloudFront Functions の使い分け: CF Functions は軽量処理（ヘッダー操作、リダイレクト）向け。Lambda@Edge はネットワークアクセスや複雑なロジック向け。今回は「オリジンリクエストのパス書き換え」が必要なので Lambda@Edge が適切。'
  },
  {
    id: 'v2-19',
    level: 'intermediate',
    category: 'アーキテクチャ判断',
    question: 'DynamoDB テーブルの変更を Elasticsearch にリアルタイム同期したい。変更の順序が重要で、同じアイテムの変更は必ず発生順に処理される必要がある。Kinesis Data Streams for DynamoDB と DynamoDB Streams + Lambda のどちらが適切か？',
    choices: [
      { id: 'A', text: 'Kinesis Data Streams — シャード数を増やしてスループットを上げられるため' },
      { id: 'B', text: 'DynamoDB Streams + Lambda — 同一パーティションキーの変更が同一シャードに入り、順序が保証されるため' },
      { id: 'C', text: 'どちらでも順序保証される。Kinesis の方がスループットが高いので Kinesis を選ぶべき' },
      { id: 'D', text: 'DynamoDB Streams + Lambda — Lambda の同時実行数 = シャード数のため順序が崩れないが、Kinesis では崩れる' }
    ],
    correct: 'B',
    explanation: 'DynamoDB Streams は、同一パーティションキーの変更が同一シャードに書き込まれ、そのシャード内で時系列順序が保証される。Lambda のイベントソースマッピングはシャードごとに順次処理するため、同一アイテムの変更順序が確実に維持される。',
    why_not: {
      'A': 'Kinesis Data Streams for DynamoDB もパーティションキーベースでシャードに振り分けるが、シャード分割（リシャーディング）時に順序が崩れるリスクがある。また、Kinesis のシャードイテレータ管理はDynamoDB Streamsより複雑。',
      'C': '両方とも基本的には順序保証されるが、「どちらでも同じ」ではない。Kinesis はシャード管理・リシャーディング時の順序保証に追加の考慮が必要。',
      'D': 'Kinesis でも同一シャード内の順序は保証される。「Kinesis では崩れる」は不正確。ただし DynamoDB Streams のほうがシンプルに順序保証を実現できる。'
    },
    deep_insight: 'DynamoDB Streams vs Kinesis Data Streams for DynamoDB の選定基準: Streams はシンプルで順序保証が強い（24時間保持、最大2コンシューマー）。Kinesis は長期保持（最大365日）、多数コンシューマー、高スループットが必要な場合に選ぶ。順序保証が最優先なら DynamoDB Streams。'
  },
  {
    id: 'v2-20',
    level: 'advanced',
    category: 'アーキテクチャ判断',
    question: '本番のAurora MySQL クラスターで、メジャーバージョンアップを実施したい。要件: ダウンタイム1分以内、問題発生時に即座に元のバージョンに戻せること。最適な方法は？',
    choices: [
      { id: 'A', text: 'Aurora のインプレースアップグレードを実行する' },
      { id: 'B', text: 'Blue/Green デプロイで Green 環境にアップグレードを適用し、検証後にスイッチオーバーする' },
      { id: 'C', text: 'スナップショットを取得 → 新バージョンで復元 → DNS を切り替える' },
      { id: 'D', text: 'Read Replica を新バージョンで作成し、昇格させる' }
    ],
    correct: 'B',
    explanation: 'Blue/Green デプロイは現行（Blue）と同じ構成のGreen環境を自動作成し、Greenに新バージョンを適用して検証できる。スイッチオーバーはbinlogレプリケーションのラグがゼロになったタイミングで数秒で完了し、問題時はBlueに即切り戻し可能。',
    why_not: {
      'A': 'インプレースアップグレードはダウンタイムが長い（数分〜十数分）。また失敗した場合の切り戻しがスナップショットからの復元になり、さらに時間がかかる。',
      'C': 'スナップショット復元は新しいクラスターの起動に時間がかかる（数十分）。DNS切り替え後に問題が見つかった場合、元のクラスターに戻すのも手動で複雑。',
      'D': 'Aurora の Read Replica はプライマリと同じエンジンバージョンで動作する。異なるバージョンの Read Replica は作成できない。'
    },
    deep_insight: 'Blue/Green デプロイのメリット: (1)Green で事前検証可能。(2)スイッチオーバーは秒単位。(3)切り戻しが容易。(4)本番への影響ゼロで検証。メジャーバージョンアップだけでなく、パラメータ変更やスキーマ変更にも使える。'
  }
];

if (typeof module !== 'undefined') module.exports = { QUESTIONS_V2 };
